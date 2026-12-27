// Studio de transformation IA — fonctions serveur du Studio pédagogique.
// Chaque opération : identité vérifiée, adhésion + permission « courses.manage »,
// académie résolue côté serveur, quotas IA, appels IA réels, état persistant.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { studioContext } from "@/lib/studioContext.server";
import { getUsage, reserveQuota, releaseQuota } from "@/lib/aiQuota.server";
import {
  MEDIA_MAX_MB,
  composeTranscriptText,
  normalizeCues,
  normalizeParams,
  parseSubtitleCues,
} from "@/lib/transformationShared";
import {
  MODEL_LABEL,
  TRANSFORM_LIMITS,
  analyzeSource,
  buildProposal,
  chatWithPedagogicalEngineer,
  composeLessonContent,
  detectFormat,
  extractSourceText,
  generateLessonContent,
  generateQuizForLesson,
  normalizeProposal,
  readPrivateText,
  selectSegments,
  splitSegments,
} from "@/lib/transformationEngine.server";
import {
  GENERIC_NAMES,
  acquireClaim,
  assertNotDrafted,
  bumpUsage,
  loadTransformation,
  markError,
  mediaKindOf,
  nowIso,
  page,
  pushVersion,
  releaseClaim,
  scoped,
  transcriptFromText,
} from "@/lib/transformationStore.server";

const COURSE_LESSON_TYPES = [
  "video", "youtube", "vimeo", "audio", "podcast", "texte", "pdf",
  "presentation", "image", "ressource", "exercice", "quiz", "etude_cas", "live",
];

const reserve = (service, context, academy) =>
  reserveQuota(service, {
    email: context.user.email,
    feature: "transformation",
    academyId: academy.id,
  });

function withLesson(proposal, moduleIndex, lessonIndex, patch) {
  const next = JSON.parse(JSON.stringify(proposal ?? {}));
  const lesson = next.modules?.[moduleIndex]?.lessons?.[lessonIndex];
  if (!lesson)
    throw Object.assign(new Error("Leçon introuvable dans le programme"), { status: 404 });
  Object.assign(lesson, patch);
  return next;
}

const courseOf = (record) => ({
  title: record.proposal?.chosen_title || record.proposal?.titles?.[0] || record.title,
  description: record.proposal?.description ?? "",
});

// ── Liste et lecture ─────────────────────────────────────────────────────────

export const listTransformations = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { service, academy } = await studioContext(context);
    const rows = page(
      await service.entities.Transformation.filter(scoped(academy.id), {
        sort: "-created_date",
        limit: 50,
      })
    );
    const quota = await getUsage(service, {
      email: context.user.email,
      feature: "transformation",
      academyId: academy.id,
    });
    return {
      quota,
      transformations: rows.map((r) => ({
        id: r.id,
        title: r.title,
        source_type: r.source_type,
        source_name: r.source_name,
        status: r.status,
        created_date: r.created_date ?? "",
        updated_date: r.updated_date ?? "",
        draft_course_id: r.draft_course_id ?? "",
        last_error: r.last_error ?? "",
        ai_calls: r.usage?.ai_calls ?? 0,
      })),
    };
  });

export const getTransformation = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(80) }))
  .handler(async ({ data, context }) => {
    const { service, academy } = await studioContext(context);
    const record = await loadTransformation(service, academy.id, data.id);
    const quota = await getUsage(service, {
      email: context.user.email,
      feature: "transformation",
      academyId: academy.id,
    });
    return { transformation: record, quota };
  });

// ── Création de la transformation (source importée, médiathèque, texte, idée) ─

export const createTransformation = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      source_type: z.enum([
        "document",
        "mediatheque",
        "texte",
        "idee",
        "audio",
        "video",
        "transcription",
      ]),
      file_uri: z.string().max(500).optional(),
      source_name: z.string().max(240).optional(),
      mime_type: z.string().max(120).optional(),
      size_bytes: z.number().max(500 * 1024 * 1024).optional(),
      resource_id: z.string().max(80).optional(),
      source_text: z.string().max(20000).optional(),
      duration_sec: z.number().min(0).max(24 * 3600).optional(),
    })
  )
  .handler(async ({ data, context }) => {
    const { service, academy } = await studioContext(context);
    const academyId = academy.id;
    const record = {
      academy_id: academyId,
      source_type: data.source_type,
      source_name: "",
      file_uri: "",
      external_url: "",
      resource_id: "",
      mime_type: "",
      size_bytes: 0,
      media_meta: {},
      source_text: "",
      transcript_cues: [],
      transcript_meta: {},
      status: "importé",
      params: normalizeParams({ language: academy.default_language ?? "Français" }),
      versions: [],
      chat: [],
      usage: { ai_calls: 0, transcribed_sec: 0, model: MODEL_LABEL, last_at: nowIso() },
      created_by_email: context.user.email,
    };

    const privateUri = (raw, message) => {
      const uri = String(raw ?? "").trim();
      if (!uri || /^(https?:|data:)/i.test(uri) || uri.length > 500)
        throw Object.assign(new Error(message), { status: 400 });
      return uri;
    };

    const fromResource = async () => {
      const resource = await service.entities.StudioResource.get(data.resource_id ?? "").catch(() => null);
      if (!resource || resource.academy_id !== academyId)
        throw Object.assign(new Error("Ressource introuvable dans cette académie"), { status: 404 });
      if (!resource.file_uri && !resource.external_url)
        throw Object.assign(new Error("Cette ressource ne contient aucun fichier lisible"), { status: 400 });
      record.file_uri = resource.file_uri ?? "";
      record.external_url = resource.file_uri ? "" : resource.external_url ?? "";
      record.resource_id = resource.id;
      record.source_name = resource.title ?? "Ressource de la médiathèque";
      record.mime_type = resource.mime_type ?? "";
      record.size_bytes = resource.size_bytes ?? 0;
      return resource;
    };

    if (data.source_type === "document") {
      record.file_uri = privateUri(data.file_uri, "Importez d'abord votre document.");
      record.source_name = (data.source_name || "Document importé").slice(0, 240);
      record.mime_type = data.mime_type ?? "";
      record.size_bytes = data.size_bytes ?? 0;
    } else if (data.source_type === "mediatheque") {
      const resource = await fromResource();
      const mediaKind = mediaKindOf(resource.mime_type, resource.kind);
      if (mediaKind) {
        record.source_type = mediaKind;
        record.media_meta = {
          kind: mediaKind,
          duration_sec: resource.duration_min ? Number(resource.duration_min) * 60 : null,
        };
      }
    } else if (data.source_type === "audio" || data.source_type === "video") {
      const kind = data.source_type;
      if (data.resource_id) {
        const resource = await fromResource();
        const mediaKind = mediaKindOf(resource.mime_type, resource.kind) || kind;
        record.source_type = mediaKind;
        record.media_meta = {
          kind: mediaKind,
          duration_sec: resource.duration_min ? Number(resource.duration_min) * 60 : null,
        };
      } else {
        const uri = privateUri(data.file_uri, "Importez d'abord votre fichier audio ou vidéo.");
        const fmt = detectFormat({
          mime_type: data.mime_type,
          source_name: data.source_name,
          location: uri,
        });
        if (fmt !== "media")
          throw Object.assign(
            new Error(
              "Format audio/vidéo non reconnu. Formats pris en charge : MP3, WAV, M4A, OGG, OGA, WEBM, MP4, MPEG, MPGA, FLAC."
            ),
            { status: 400 }
          );
        if ((data.size_bytes ?? 0) > MEDIA_MAX_MB * 1024 * 1024)
          throw Object.assign(
            new Error(
              `Fichier trop volumineux : ${MEDIA_MAX_MB} Mo maximum pour la transcription automatique.`
            ),
            { status: 400 }
          );
        record.file_uri = uri;
        record.source_name = (
          data.source_name || (kind === "video" ? "Vidéo importée" : "Audio importé")
        ).slice(0, 240);
        record.mime_type = data.mime_type ?? "";
        record.size_bytes = data.size_bytes ?? 0;
        record.media_meta = {
          kind,
          duration_sec: data.duration_sec != null ? Number(data.duration_sec) : null,
        };
      }
      // Transcription fournie dès la création (facultatif) : aucun appel IA.
      const provided = String(data.source_text ?? "").trim();
      if (provided.length >= 20) {
        const built = transcriptFromText(provided, "fourni");
        record.source_text = built.text.slice(0, 20000);
        record.extracted_text = built.text;
        record.transcript_cues = built.cues;
        record.transcript_meta = { source: "fourni", edited: false, edited_at: "" };
        record.extraction_meta = {
          format: "transcription",
          method: built.method,
          pages: null,
          chars_total: built.charsTotal,
          truncated: built.truncated,
          has_timestamps: built.hasTimestamps,
          cues_count: built.cues.length,
          ai_call: 0,
          segments_total: splitSegments(built.text).length,
          duration_sec: record.media_meta.duration_sec ?? null,
        };
        record.status = "extrait";
      }
    } else if (data.source_type === "transcription") {
      const uri = String(data.file_uri ?? "").trim();
      if (uri) {
        record.file_uri = privateUri(uri, "Importez d'abord votre fichier de transcription.");
        const fmt = detectFormat({
          mime_type: data.mime_type,
          source_name: data.source_name,
          location: uri,
        });
        if (!["transcription", "texte"].includes(fmt))
          throw Object.assign(
            new Error("Fichier de transcription non reconnu. Formats acceptés : SRT, VTT, TXT."),
            { status: 400 }
          );
        record.source_name = (data.source_name || "Transcription importée").slice(0, 240);
        record.mime_type = data.mime_type ?? "";
        record.size_bytes = data.size_bytes ?? 0;
      } else {
        const text = String(data.source_text ?? "").trim();
        if (text.length < 20)
          throw Object.assign(new Error("La transcription est trop courte : 20 caractères minimum."), {
            status: 400,
          });
        record.source_text = text;
        record.source_name = (data.source_name ?? "").trim() || "Transcription collée";
      }
    } else {
      const text = String(data.source_text ?? "").trim();
      if (text.length < 20)
        throw Object.assign(new Error("Le texte est trop court : 20 caractères minimum."), { status: 400 });
      record.source_text = text;
      record.source_name =
        (data.source_name ?? "").trim() ||
        (data.source_type === "idee" ? "Idée de formation" : "Texte collé");
    }

    const generic = GENERIC_NAMES.includes(record.source_name);
    record.title = (
      generic ? record.source_text.slice(0, 70) : record.source_name || record.source_text.slice(0, 70)
    ).slice(0, 120) || "Nouvelle transformation";

    const created = await service.entities.Transformation.create(record);
    return { transformation: created };
  });

// ── Étape 1 : extraction réelle du texte du document ─────────────────────────

export const extractTransformation = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(80), force: z.boolean().optional() }))
  .handler(async ({ data, context }) => {
    const { service, academy } = await studioContext(context);
    const record = await loadTransformation(service, academy.id, data.id);
    if (record.extracted_text && record.extraction_meta && !data.force)
      return { transformation: record, reused: true };

    if (record.source_type === "texte" || record.source_type === "idee") {
      const text = String(record.source_text ?? "").trim();
      if (text.length < 20)
        throw Object.assign(new Error("Le texte est trop court."), { status: 400 });
      const segments = splitSegments(text);
      const updated = await service.entities.Transformation.update(record.id, {
        extracted_text: text.slice(0, TRANSFORM_LIMITS.maxChars),
        extraction_meta: {
          format: "texte",
          method:
            record.source_type === "idee"
              ? "description fournie par le coach"
              : "texte fourni par le coach",
          pages: null,
          chars_total: text.length,
          truncated: text.length > TRANSFORM_LIMITS.maxChars,
          segments_total: segments.length,
        },
        status: record.status === "importé" ? "extrait" : record.status,
        last_error: "",
      });
      return { transformation: updated, reused: false };
    }

    // Transcription fournie (SRT / VTT / TXT ou texte collé avec repères [mm:ss]) : aucun appel IA.
    if (record.source_type === "transcription") {
      let built;
      if (record.file_uri) {
        const raw = await readPrivateText(service, record.file_uri);
        const cues = normalizeCues(parseSubtitleCues(raw));
        if (cues.length) {
          const text = composeTranscriptText(cues).slice(0, TRANSFORM_LIMITS.maxChars);
          built = {
            text,
            cues,
            hasTimestamps: true,
            charsTotal: raw.length,
            truncated: raw.length > text.length,
            method: "fichier de sous-titres importé (repères temporels conservés)",
          };
        } else {
          built = transcriptFromText(raw, "texte");
        }
      } else {
        built = transcriptFromText(record.source_text, "texte");
      }
      if (built.text.trim().length < 20)
        throw Object.assign(new Error("La transcription est vide ou trop courte."), { status: 422 });
      const segments = splitSegments(built.text);
      const updated = await service.entities.Transformation.update(record.id, {
        extracted_text: built.text,
        transcript_cues: built.cues,
        transcript_meta: {
          source: built.hasTimestamps ? "horodatée" : "texte",
          edited: false,
          edited_at: "",
        },
        extraction_meta: {
          format: "transcription",
          method: built.method,
          pages: null,
          chars_total: built.charsTotal,
          truncated: built.truncated,
          has_timestamps: built.hasTimestamps,
          cues_count: built.cues.length,
          ai_call: 0,
          segments_total: segments.length,
        },
        status: record.status === "importé" ? "extrait" : record.status,
        last_error: "",
      });
      return { transformation: updated, reused: false };
    }

    // Audio / vidéo : la transcription (automatique ou fournie) tient lieu de texte extrait.
    if (record.source_type === "audio" || record.source_type === "video") {
      if (!record.extracted_text)
        throw Object.assign(
          new Error(
            "Transcrivez d'abord l'audio ou la vidéo (ou fournissez une transcription) avant l'analyse."
          ),
          { status: 400 }
        );
      const segments = splitSegments(record.extracted_text);
      const updated = await service.entities.Transformation.update(record.id, {
        extraction_meta: {
          ...(record.extraction_meta ?? {}),
          format: "transcription",
          segments_total: segments.length,
          chars_total: Math.max(
            record.extraction_meta?.chars_total ?? 0,
            record.extracted_text.length
          ),
          duration_sec:
            record.media_meta?.duration_sec ?? record.extraction_meta?.duration_sec ?? null,
        },
        status: record.status === "importé" ? "extrait" : record.status,
        last_error: "",
      });
      return { transformation: updated, reused: true };
    }

    const quota = await reserve(service, context, academy);
    if (!quota.allowed) return { quotaExceeded: true, message: quota.message };
    try {
      const extracted = await extractSourceText(service, {
        file_uri: record.file_uri,
        external_url: record.external_url,
        mime_type: record.mime_type,
        source_name: record.source_name,
      });
      if (!extracted.text || extracted.text.trim().length < 20)
        throw Object.assign(
          new Error("Aucun texte exploitable n'a été trouvé dans ce document (document vide ou illisible)."),
          { status: 422, code: "EMPTY_TEXT" }
        );
      const segments = splitSegments(extracted.text);
      const updated = await service.entities.Transformation.update(record.id, {
        extracted_text: extracted.text,
        extraction_meta: {
          ...extracted.meta,
          segments_total: segments.length,
          chars_total: Math.max(extracted.meta.chars_total ?? 0, extracted.text.length),
        },
        status: record.status === "importé" ? "extrait" : record.status,
        last_error: "",
        usage: bumpUsage(record.usage, extracted.meta.ai_call ? 1 : 0),
      });
      return { transformation: updated, reused: false };
    } catch (error) {
      await releaseQuota(service, quota.logId);
      await markError(service, record.id, error);
      throw error;
    }
  });

// ── Étape 2 : analyse pédagogique du texte (par segments) ────────────────────

export const analyzeTransformation = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(80), force: z.boolean().optional() }))
  .handler(async ({ data, context }) => {
    const { service, academy } = await studioContext(context);
    const record = await loadTransformation(service, academy.id, data.id);
    const text = String(record.extracted_text ?? "");
    if (text.trim().length < 20)
      throw Object.assign(new Error("Préparez d'abord le texte ou la transcription de la source avant l'analyse."), {
        status: 400,
      });
    if (record.analysis && !data.force) return { transformation: record, reused: true };

    const quota = await reserve(service, context, academy);
    if (!quota.allowed) return { quotaExceeded: true, message: quota.message };
    try {
      const segments = splitSegments(text);
      const selection = selectSegments(segments, TRANSFORM_LIMITS.maxSegments);
      const { analysis, calls, coverage } = await analyzeSource(service, {
        segments: selection.indices.map((i) => ({
          index: i,
          total: selection.total,
          text: segments[i],
        })),
        sourceName: record.source_name || record.title,
        meta: record.extraction_meta ?? {},
        mode: normalizeParams(record.params).mode,
        charsTotal: text.length,
      });
      const updated = await service.entities.Transformation.update(record.id, {
        analysis,
        extraction_meta: {
          ...(record.extraction_meta ?? {}),
          segments_total: selection.total,
          segments_analyzed: coverage.segments,
          chars_analyzed: coverage.chars,
          coverage_percent: coverage.percent,
        },
        status: ["importé", "extrait"].includes(record.status) ? "analysé" : record.status,
        last_error: "",
        usage: bumpUsage(record.usage, calls),
      });
      return { transformation: updated };
    } catch (error) {
      await releaseQuota(service, quota.logId);
      await markError(service, record.id, error);
      throw error;
    }
  });

// ── Étape 3 : proposition du programme ───────────────────────────────────────

export const generateProposal = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().min(1).max(80),
      params: z.object({}).passthrough().optional(),
    })
  )
  .handler(async ({ data, context }) => {
    const { service, academy } = await studioContext(context);
    const record = await loadTransformation(service, academy.id, data.id);
    assertNotDrafted(record);
    if (!record.analysis)
      throw Object.assign(new Error("Lancez d'abord l'analyse du document."), { status: 400 });
    const params = normalizeParams({ ...(record.params ?? {}), ...(data.params ?? {}) });

    const quota = await reserve(service, context, academy);
    if (!quota.allowed) return { quotaExceeded: true, message: quota.message };
    try {
      const { proposal, calls } = await buildProposal(service, {
        analysis: record.analysis,
        params,
        sourceName: record.source_name || record.title,
        excerpt: String(record.extracted_text ?? "").slice(0, 10000),
        meta: record.extraction_meta ?? {},
      });
      const updated = await service.entities.Transformation.update(record.id, {
        params,
        proposal,
        versions: record.proposal
          ? pushVersion(record.versions, "Avant nouvelle proposition", record.proposal)
          : record.versions ?? [],
        program_validated: false,
        status: "programme",
        last_error: "",
        usage: bumpUsage(record.usage, calls),
      });
      return { transformation: updated };
    } catch (error) {
      await releaseQuota(service, quota.logId);
      await markError(service, record.id, error);
      throw error;
    }
  });

// ── Modification manuelle, validation, versions ──────────────────────────────

export const saveProposal = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().min(1).max(80),
      proposal: z.object({}).passthrough(),
      label: z.string().max(120).optional(),
    })
  )
  .handler(async ({ data, context }) => {
    const { service, academy } = await studioContext(context);
    const record = await loadTransformation(service, academy.id, data.id);
    assertNotDrafted(record);
    if (!record.proposal)
      throw Object.assign(new Error("Aucune proposition à modifier."), { status: 400 });
    const proposal = normalizeProposal(data.proposal);
    const updated = await service.entities.Transformation.update(record.id, {
      proposal,
      versions: pushVersion(
        record.versions,
        data.label || "Avant modification manuelle",
        record.proposal
      ),
      program_validated: false,
      status: record.status === "validé" ? "programme" : record.status,
      last_error: "",
    });
    return { transformation: updated };
  });

export const validateProposal = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(80) }))
  .handler(async ({ data, context }) => {
    const { service, academy } = await studioContext(context);
    const record = await loadTransformation(service, academy.id, data.id);
    assertNotDrafted(record);
    if (!record.proposal)
      throw Object.assign(new Error("Générez d'abord une proposition de programme."), { status: 400 });
    const total = (record.proposal.modules ?? []).reduce(
      (s, m) => s + (m.lessons?.length ?? 0),
      0
    );
    if (!total)
      throw Object.assign(new Error("Ajoutez au moins une leçon avant de valider le programme."), {
        status: 400,
      });
    const updated = await service.entities.Transformation.update(record.id, {
      program_validated: true,
      status: "validé",
      last_error: "",
    });
    return { transformation: updated };
  });

export const restoreVersion = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(80), version_id: z.string().min(1).max(80) }))
  .handler(async ({ data, context }) => {
    const { service, academy } = await studioContext(context);
    const record = await loadTransformation(service, academy.id, data.id);
    assertNotDrafted(record);
    const version = (record.versions ?? []).find((v) => v.id === data.version_id);
    if (!version?.proposal)
      throw Object.assign(new Error("Version introuvable."), { status: 404 });
    const remaining = (record.versions ?? []).filter((v) => v.id !== version.id);
    const versions = pushVersion(remaining, "Avant restauration", record.proposal).slice(-6);
    const updated = await service.entities.Transformation.update(record.id, {
      proposal: normalizeProposal(version.proposal),
      versions,
      program_validated: false,
      status: "programme",
      last_error: "",
    });
    return { transformation: updated };
  });

// ── Étape 4 : génération des contenus de leçons ──────────────────────────────

export const generateLesson = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().min(1).max(80),
      module_index: z.number().int().min(0).max(20),
      lesson_index: z.number().int().min(0).max(40),
    })
  )
  .handler(async ({ data, context }) => {
    const { service, academy } = await studioContext(context);
    const record = await loadTransformation(service, academy.id, data.id);
    assertNotDrafted(record);
    if (!record.proposal)
      throw Object.assign(new Error("Générez d'abord une proposition de programme."), { status: 400 });
    if (!record.program_validated)
      throw Object.assign(new Error("Validez d'abord le programme avant de générer les leçons."), {
        status: 400,
      });
    const module = record.proposal.modules?.[data.module_index];
    const lesson = module?.lessons?.[data.lesson_index];
    if (!module || !lesson)
      throw Object.assign(new Error("Leçon introuvable dans le programme."), { status: 404 });
    if (lesson.lesson_type === "quiz")
      throw Object.assign(new Error("Cette leçon est un quiz : utilisez « Générer le quiz »."), {
        status: 400,
      });

    const quota = await reserve(service, context, academy);
    if (!quota.allowed) return { quotaExceeded: true, message: quota.message };
    try {
      const res = await generateLessonContent(service, {
        lesson,
        module,
        course: courseOf(record),
        params: record.params,
        analysis: record.analysis,
        excerpt: String(record.extracted_text ?? "").slice(0, 8000),
        mode: normalizeParams(record.params).mode,
      });
      const proposal = withLesson(record.proposal, data.module_index, data.lesson_index, res.content);
      const updated = await service.entities.Transformation.update(record.id, {
        proposal,
        status: ["validé", "leçons"].includes(record.status) ? "leçons" : record.status,
        last_error: "",
        usage: bumpUsage(record.usage, res.calls),
      });
      return { transformation: updated };
    } catch (error) {
      await releaseQuota(service, quota.logId);
      await markError(service, record.id, error);
      throw error;
    }
  });

export const generateModuleLessons = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().min(1).max(80),
      module_index: z.number().int().min(0).max(20),
    })
  )
  .handler(async ({ data, context }) => {
    const { service, academy } = await studioContext(context);
    const record = await loadTransformation(service, academy.id, data.id);
    assertNotDrafted(record);
    if (!record.proposal)
      throw Object.assign(new Error("Générez d'abord une proposition de programme."), { status: 400 });
    if (!record.program_validated)
      throw Object.assign(new Error("Validez d'abord le programme avant de générer les leçons."), {
        status: 400,
      });
    const module = record.proposal.modules?.[data.module_index];
    if (!module)
      throw Object.assign(new Error("Module introuvable dans le programme."), { status: 404 });

    const targets = (module.lessons ?? [])
      .map((l, li) => ({ li, lesson: l }))
      .filter((t) => t.lesson.lesson_type !== "quiz" && !t.lesson.generated);
    if (!targets.length)
      return {
        transformation: record,
        generated: 0,
        message: "Toutes les leçons de ce module sont déjà générées.",
      };
    if (targets.length > 12)
      throw Object.assign(
        new Error("Ce module contient trop de leçons pour une génération groupée (12 maximum). Générez-les une par une."),
        { status: 400 }
      );

    let proposal = record.proposal;
    let usage = record.usage;
    let generated = 0;
    let stopped = "";
    for (const target of targets) {
      const quota = await reserve(service, context, academy);
      if (!quota.allowed) {
        stopped = quota.message;
        break;
      }
      try {
        const currentModule = proposal.modules[data.module_index];
        const res = await generateLessonContent(service, {
          lesson: currentModule.lessons[target.li],
          module: currentModule,
          course: courseOf(record),
          params: record.params,
          analysis: record.analysis,
          excerpt: String(record.extracted_text ?? "").slice(0, 8000),
          mode: normalizeParams(record.params).mode,
        });
        proposal = withLesson(proposal, data.module_index, target.li, res.content);
        usage = bumpUsage(usage, res.calls);
        generated += 1;
        await service.entities.Transformation.update(record.id, {
          proposal,
          usage,
          status: "leçons",
          last_error: "",
        });
      } catch (error) {
        await releaseQuota(service, quota.logId);
        await markError(service, record.id, error, { proposal, usage });
        throw error;
      }
    }
    const fresh = await service.entities.Transformation.get(record.id);
    return { transformation: fresh, generated, quotaExceeded: Boolean(stopped), message: stopped };
  });

export const generateAllLessons = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(80), confirm: z.literal(true) }))
  .handler(async ({ data, context }) => {
    const { service, academy } = await studioContext(context);
    const record = await loadTransformation(service, academy.id, data.id);
    assertNotDrafted(record);
    if (!record.proposal)
      throw Object.assign(new Error("Générez d'abord une proposition de programme."), { status: 400 });
    if (!record.program_validated)
      throw Object.assign(new Error("Validez d'abord le programme avant de générer les leçons."), {
        status: 400,
      });

    const targets = [];
    (record.proposal.modules ?? []).forEach((m, mi) => {
      (m.lessons ?? []).forEach((l, li) => {
        if (l.lesson_type !== "quiz" && !l.generated) targets.push({ mi, li });
      });
    });
    if (!targets.length)
      return {
        transformation: record,
        generated: 0,
        total: 0,
        message: "Toutes les leçons sont déjà générées.",
      };
    if (targets.length > TRANSFORM_LIMITS.maxLessonsBatch)
      throw Object.assign(
        new Error(
          `Cette formation compte ${targets.length} leçons à générer : la limite d'une génération groupée est de ${TRANSFORM_LIMITS.maxLessonsBatch}. Générez les leçons module par module.`
        ),
        { status: 400 }
      );

    let proposal = record.proposal;
    let usage = record.usage;
    let generated = 0;
    let stopped = "";
    for (const target of targets) {
      const quota = await reserve(service, context, academy);
      if (!quota.allowed) {
        stopped = quota.message;
        break;
      }
      try {
        const currentModule = proposal.modules[target.mi];
        const res = await generateLessonContent(service, {
          lesson: currentModule.lessons[target.li],
          module: currentModule,
          course: courseOf(record),
          params: record.params,
          analysis: record.analysis,
          excerpt: String(record.extracted_text ?? "").slice(0, 8000),
          mode: normalizeParams(record.params).mode,
        });
        proposal = withLesson(proposal, target.mi, target.li, res.content);
        usage = bumpUsage(usage, res.calls);
        generated += 1;
        await service.entities.Transformation.update(record.id, {
          proposal,
          usage,
          status: "leçons",
          last_error: "",
        });
      } catch (error) {
        await releaseQuota(service, quota.logId);
        await markError(service, record.id, error, { proposal, usage });
        throw error;
      }
    }
    const fresh = await service.entities.Transformation.get(record.id);
    return {
      transformation: fresh,
      generated,
      total: targets.length,
      quotaExceeded: Boolean(stopped),
      message: stopped,
    };
  });

// ── Évaluations : quiz rattaché à une leçon ──────────────────────────────────

export const generateQuiz = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().min(1).max(80),
      module_index: z.number().int().min(0).max(20),
      lesson_index: z.number().int().min(0).max(40),
    })
  )
  .handler(async ({ data, context }) => {
    const { service, academy } = await studioContext(context);
    const record = await loadTransformation(service, academy.id, data.id);
    assertNotDrafted(record);
    if (!record.proposal || !record.program_validated)
      throw Object.assign(
        new Error("Validez d'abord le programme avant de générer les évaluations."),
        { status: 400 }
      );
    const module = record.proposal.modules?.[data.module_index];
    const lesson = module?.lessons?.[data.lesson_index];
    if (!module || !lesson)
      throw Object.assign(new Error("Leçon introuvable dans le programme."), { status: 404 });
    if (lesson.lesson_type === "quiz")
      throw Object.assign(new Error("Choisissez une leçon de contenu pour générer son quiz."), {
        status: 400,
      });
    if (!lesson.generated || !lesson.content)
      throw Object.assign(new Error("Générez d'abord le contenu de la leçon avant son quiz."), {
        status: 400,
      });

    const quota = await reserve(service, context, academy);
    if (!quota.allowed) return { quotaExceeded: true, message: quota.message };
    try {
      const res = await generateQuizForLesson(service, {
        lesson,
        module,
        course: courseOf(record),
        mode: normalizeParams(record.params).mode,
      });
      if (!res.quiz.questions.length)
        throw Object.assign(
          new Error("L'IA n'a pas produit de questions exploitables. Réessayez."),
          { status: 502 }
        );
      const quizLesson = {
        title: `Quiz — ${lesson.title}`.slice(0, 160),
        objective: `Vérifier la compréhension de la leçon « ${lesson.title} ».`,
        duration_min: 10,
        lesson_type: "quiz",
        key_points: [],
        content: "",
        exercise: null,
        reflection_questions: [],
        sources: lesson.sources ?? [],
        quiz: res.quiz,
        generated: true,
        generated_from_title: lesson.title,
      };
      const next = JSON.parse(JSON.stringify(record.proposal));
      const lessons = next.modules[data.module_index].lessons;
      const existingIdx = lessons.findIndex(
        (l) => l.lesson_type === "quiz" && l.generated_from_title === lesson.title
      );
      if (existingIdx >= 0) lessons[existingIdx] = { ...lessons[existingIdx], ...quizLesson };
      else lessons.splice(data.lesson_index + 1, 0, quizLesson);
      const proposal = normalizeProposal(next);
      const updated = await service.entities.Transformation.update(record.id, {
        proposal,
        status: "leçons",
        last_error: "",
        usage: bumpUsage(record.usage, res.calls),
      });
      return { transformation: updated };
    } catch (error) {
      await releaseQuota(service, quota.logId);
      await markError(service, record.id, error);
      throw error;
    }
  });

// ── Dialogue avec l'ingénieur pédagogique ────────────────────────────────────

export const chatWithEngineer = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().min(1).max(80),
      message: z.string().min(4).max(1500),
    })
  )
  .handler(async ({ data, context }) => {
    const { service, academy } = await studioContext(context);
    const record = await loadTransformation(service, academy.id, data.id);
    if (!record.analysis && !record.proposal)
      throw Object.assign(new Error("Lancez d'abord l'analyse du document."), { status: 400 });
    const message = data.message.trim();

    const quota = await reserve(service, context, academy);
    if (!quota.allowed) return { quotaExceeded: true, message: quota.message };
    try {
      const res = await chatWithPedagogicalEngineer(service, { record, message });
      const chat = [
        ...(record.chat ?? []),
        { role: "coach", text: message, at: nowIso() },
        { role: "ia", text: res.reply, at: nowIso() },
      ].slice(-20);
      const updated = await service.entities.Transformation.update(record.id, {
        chat,
        last_error: "",
        usage: bumpUsage(record.usage, res.calls),
      });
      return {
        transformation: updated,
        reply: res.reply,
        proposal: res.revisedProposal,
      };
    } catch (error) {
      await releaseQuota(service, quota.logId);
      await markError(service, record.id, error);
      throw error;
    }
  });

// ── Étape 5 : enregistrement réel en brouillon dans le Studio ────────────────

const slugify = (value) =>
  String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "formation";

async function uniqueCourseSlug(service, academyId, title) {
  const base = slugify(title);
  const existing = page(
    await service.entities.Course.filter(scoped(academyId), { limit: 200 })
  );
  const taken = new Set(existing.map((c) => c.slug).filter(Boolean));
  let slug = base;
  let n = 2;
  while (taken.has(slug)) {
    slug = `${base}-${n}`;
    n += 1;
  }
  return slug;
}

export const createDraftCourse = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(80) }))
  .handler(async ({ data, context }) => {
    const { service, academy } = await studioContext(context);
    const record = await loadTransformation(service, academy.id, data.id);

    // Anti-doublon : un brouillon déjà créé pour cette transformation est renvoyé tel quel.
    if (record.draft_course_id) {
      const existing = await service.entities.Course.get(record.draft_course_id).catch(() => null);
      if (existing && existing.academy_id === academy.id)
        return { course: existing, already: true };
    }
    if (!record.proposal)
      throw Object.assign(new Error("Aucun programme à transformer en formation."), { status: 400 });
    if (!record.program_validated)
      throw Object.assign(
        new Error("Validez d'abord le programme avec l'IA avant de créer le brouillon."),
        { status: 400 }
      );

    // Un double clic ou une relance ne crée jamais un second brouillon.
    const claimToken = await acquireClaim(service, record.id);
    if (!claimToken)
      return {
        busy: true,
        already: false,
        message: "Création du brouillon déjà en cours : patientez un instant.",
      };
    try {
      const fresh = await service.entities.Transformation.get(record.id).catch(() => record);
      if (fresh?.draft_course_id) {
        const existing = await service.entities.Course.get(fresh.draft_course_id).catch(() => null);
        if (existing && existing.academy_id === academy.id)
          return { course: existing, already: true };
      }

    const proposal = record.proposal;
    const params = normalizeParams(record.params);
    const title = (
      proposal.chosen_title || proposal.titles?.[0] || record.title || "Formation"
    ).slice(0, 160);
    const slug = await uniqueCourseSlug(service, academy.id, title);
    const modules = Array.isArray(proposal.modules) ? proposal.modules : [];

    const course = await service.entities.Course.create({
      academy_id: academy.id,
      title,
      subtitle: params.outcome ? params.outcome.slice(0, 160) : "",
      description: proposal.description ?? "",
      long_description: proposal.description ?? "",
      objectives: proposal.objectives ?? [],
      skills: proposal.skills ?? [],
      prerequisites: proposal.prerequisites ?? [],
      outcomes: proposal.skills ?? [],
      audience: params.audience || record.analysis?.audience || "",
      level: params.level || "",
      language: params.language || "Français",
      estimated_duration: proposal.duration || "",
      format: ["en_ligne", "presentiel", "hybride"].includes(params.format)
        ? params.format
        : "en_ligne",
      pace: params.pace || "",
      currency: academy.currency ?? "FCFA",
      is_free: true,
      price_fcfa: 0,
      progression_mode: "libre",
      certificate_enabled: true,
      status: "brouillon",
      published: false,
      modules_count: modules.length,
      students_count: 0,
      slug,
      instructor: context.user.full_name || "",
      studio_updated_at: nowIso(),
    });

    let lessonCount = 0;
    try {
      for (let mi = 0; mi < modules.length; mi += 1) {
        const m = modules[mi];
        const lessons = Array.isArray(m.lessons) ? m.lessons : [];
        const moduleRecord = await service.entities.Module.create({
          academy_id: academy.id,
          course_id: course.id,
          title: m.title || `Module ${mi + 1}`,
          description: m.description ?? "",
          position: mi + 1,
          duration_min: lessons.reduce((s, l) => s + (Number(l.duration_min) || 0), 0),
          archived: false,
        });
        for (let li = 0; li < lessons.length; li += 1) {
          const l = lessons[li];
          const isQuiz = l.lesson_type === "quiz" && l.quiz?.questions?.length;
          const payload = {
            academy_id: academy.id,
            course_id: course.id,
            module_id: moduleRecord.id,
            title: l.title || `Leçon ${li + 1}`,
            description: l.objective ?? "",
            position: li + 1,
            duration_min: Number(l.duration_min) || 15,
            lesson_type: isQuiz
              ? "quiz"
              : COURSE_LESSON_TYPES.includes(l.lesson_type)
                ? l.lesson_type
                : "texte",
            content: isQuiz ? "" : composeLessonContent(l),
            instructions: l.objective ?? "",
            objectives: l.key_points ?? [],
            resources: (l.sources ?? []).map((s) =>
              `Source : ${s} — ${record.source_name || record.title}`.slice(0, 240)
            ),
            is_free_preview: false,
            archived: false,
          };
          if (isQuiz) payload.quiz = l.quiz;
          await service.entities.Lesson.create(payload);
          lessonCount += 1;
        }
      }
    } catch (error) {
      await service.entities.Lesson.deleteMany(scoped(academy.id, { course_id: course.id })).catch(() => {});
      await service.entities.Module.deleteMany(scoped(academy.id, { course_id: course.id })).catch(() => {});
      await service.entities.Course.delete(course.id).catch(() => {});
      await markError(service, record.id, error);
      throw error;
    }

    const updated = await service.entities.Transformation.update(record.id, {
      draft_course_id: course.id,
      status: "brouillon",
      last_error: "",
    });
    return {
      course,
      transformation: updated,
      already: false,
      modules: modules.length,
      lessons: lessonCount,
    };
    } finally {
      await releaseClaim(service, record.id, claimToken);
    }
  });
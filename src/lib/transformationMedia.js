// Studio de transformation IA — sources audio / vidéo et transcription.
// Chaque opération : identité vérifiée, adhésion + permission « courses.manage »,
// académie résolue côté serveur, appartenance des fichiers revérifiée, quotas IA.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { studioContext } from "@/lib/studioContext.server";
import { reserveQuota, releaseQuota } from "@/lib/aiQuota.server";
import {
  MEDIA_MAX_MB,
  composeTranscriptText,
  normalizeCues,
  parseSubtitleCues,
} from "@/lib/transformationShared";
import {
  TRANSFORM_LIMITS,
  detectFormat,
  readPrivateText,
  splitSegments,
  transcribeSource,
} from "@/lib/transformationEngine.server";
import {
  acquireClaim,
  assertNotDrafted,
  bumpUsage,
  clearDerived,
  loadTransformation,
  markError,
  mediaKindOf,
  nowIso,
  releaseClaim,
  transcriptFromText,
} from "@/lib/transformationStore.server";

const reserve = (service, context, academy) =>
  reserveQuota(service, {
    email: context.user.email,
    feature: "transformation",
    academyId: academy.id,
  });

export const transcribeTransformation = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(80), force: z.boolean().optional() }))
  .handler(async ({ data, context }) => {
    const { service, academy } = await studioContext(context);
    const record = await loadTransformation(service, academy.id, data.id);
    if (!["audio", "video"].includes(record.source_type))
      throw Object.assign(new Error("Cette source n'est pas un audio ou une vidéo."), { status: 400 });
    if (record.extracted_text && !data.force) return { transformation: record, reused: true };

    // Source de vérité du fichier : la ressource de la médiathèque si elle est liée.
    let fileUri = record.file_uri ?? "";
    let mimeType = record.mime_type ?? "";
    let sourceName = record.source_name ?? record.title ?? "";
    let sizeBytes = Number(record.size_bytes) || 0;
    let durationSec = record.media_meta?.duration_sec ?? null;
    if (record.resource_id) {
      const resource = await service.entities.StudioResource.get(record.resource_id).catch(() => null);
      if (!resource || resource.academy_id !== academy.id)
        throw Object.assign(new Error("Ressource introuvable dans cette académie"), { status: 404 });
      fileUri = resource.file_uri ?? "";
      mimeType = resource.mime_type ?? "";
      sourceName = resource.title ?? sourceName;
      sizeBytes = Number(resource.size_bytes) || 0;
      durationSec = durationSec ?? (resource.duration_min ? Number(resource.duration_min) * 60 : null);
    }
    if (!fileUri)
      throw Object.assign(
        new Error(
          "La transcription automatique n'est disponible que pour un fichier importé (stocké privément). Fournissez une transcription pour ce lien externe."
        ),
        { status: 400 }
      );
    if (sizeBytes > MEDIA_MAX_MB * 1024 * 1024)
      throw Object.assign(
        new Error(
          `Fichier trop volumineux pour la transcription automatique (${MEDIA_MAX_MB} Mo maximum). Fournissez une transcription ou un extrait plus court.`
        ),
        { status: 413 }
      );

    // Un double clic ou une relance pendant le traitement ne retranscrit pas la source.
    const token = await acquireClaim(service, record.id);
    if (!token)
      return {
        busy: true,
        transformation: record,
        message: "Transcription déjà en cours : patientez quelques instants.",
      };

    const quota = await reserve(service, context, academy);
    if (!quota.allowed) {
      await releaseClaim(service, record.id, token);
      return { quotaExceeded: true, message: quota.message };
    }
    try {
      const res = await transcribeSource(service, {
        file_uri: fileUri,
        mime_type: mimeType,
        source_name: sourceName,
      });
      const segments = splitSegments(res.text);
      const updated = await service.entities.Transformation.update(record.id, {
        extracted_text: res.text,
        transcript_cues: [],
        transcript_meta: { source: "auto", edited: false, edited_at: "" },
        extraction_meta: { ...res.meta, segments_total: segments.length, duration_sec: durationSec },
        media_meta: { ...(record.media_meta ?? {}), duration_sec: durationSec },
        status: ["importé", "extrait"].includes(record.status) ? "extrait" : record.status,
        last_error: "",
        usage: bumpUsage(record.usage, 1, { transcribed_sec: durationSec || 0 }),
      });
      return { transformation: updated, reused: false };
    } catch (error) {
      await releaseQuota(service, quota.logId);
      await markError(service, record.id, error);
      throw error;
    } finally {
      await releaseClaim(service, record.id, token);
    }
  });

export const attachTranscript = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().min(1).max(80),
      source_text: z.string().max(20000).optional(),
      file_uri: z.string().max(500).optional(),
      source_name: z.string().max(240).optional(),
      mime_type: z.string().max(120).optional(),
    })
  )
  .handler(async ({ data, context }) => {
    const { service, academy } = await studioContext(context);
    const record = await loadTransformation(service, academy.id, data.id);
    assertNotDrafted(record);

    let built;
    if (data.file_uri) {
      const uri = String(data.file_uri).trim();
      if (!uri || /^(https?:|data:)/i.test(uri) || uri.length > 500)
        throw Object.assign(new Error("Importez d'abord le fichier de transcription."), { status: 400 });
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
      const raw = await readPrivateText(service, uri);
      const cues = normalizeCues(parseSubtitleCues(raw));
      if (cues.length) {
        const text = composeTranscriptText(cues).slice(0, TRANSFORM_LIMITS.maxChars);
        built = {
          text,
          cues,
          hasTimestamps: true,
          charsTotal: raw.length,
          truncated: raw.length > text.length,
          method:
            fmt === "transcription"
              ? "fichier de sous-titres importé (repères temporels conservés)"
              : "fichier texte importé",
        };
      } else {
        built = transcriptFromText(raw, "texte");
      }
    } else {
      const text = String(data.source_text ?? "").trim();
      if (text.length < 20)
        throw Object.assign(new Error("La transcription est trop courte : 20 caractères minimum."), {
          status: 400,
        });
      built = transcriptFromText(text, "fourni");
    }
    if (built.text.trim().length < 20)
      throw Object.assign(new Error("La transcription est vide ou illisible."), { status: 422 });

    const segments = splitSegments(built.text);
    const updated = await service.entities.Transformation.update(record.id, {
      extracted_text: built.text,
      transcript_cues: built.cues,
      transcript_meta: {
        source: built.hasTimestamps ? "fourni_horodate" : "fourni",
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
        duration_sec: record.media_meta?.duration_sec ?? null,
      },
      status: ["importé", "extrait"].includes(record.status) ? "extrait" : record.status,
      last_error: "",
    });
    const hadDerived = Boolean(updated.analysis || updated.proposal);
    const final = hadDerived ? await clearDerived(service, updated) : updated;
    return { transformation: final, cleared: hadDerived };
  });

export const saveTranscript = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().min(1).max(80),
      text: z.string().max(80000).optional(),
      cues: z
        .array(
          z.object({
            start: z.number().nullable().optional(),
            end: z.number().nullable().optional(),
            text: z.string().max(4000),
          })
        )
        .max(600)
        .optional(),
    })
  )
  .handler(async ({ data, context }) => {
    const { service, academy } = await studioContext(context);
    const record = await loadTransformation(service, academy.id, data.id);
    assertNotDrafted(record);
    const meta = record.extraction_meta ?? {};

    let text = "";
    let cues = [];
    let hasTimestamps = false;
    if (Array.isArray(data.cues) && data.cues.length) {
      cues = normalizeCues(data.cues);
      text = composeTranscriptText(cues);
      hasTimestamps = cues.some((c) => c.start != null);
      if (!text.trim()) throw Object.assign(new Error("La transcription est vide."), { status: 400 });
    } else {
      text = String(data.text ?? "")
        .trim()
        .slice(0, TRANSFORM_LIMITS.maxChars);
      if (text.length < 20)
        throw Object.assign(new Error("La transcription est trop courte : 20 caractères minimum."), {
          status: 400,
        });
    }

    const segments = splitSegments(text);
    const updated = await service.entities.Transformation.update(record.id, {
      extracted_text: text,
      transcript_cues: cues,
      transcript_meta: { ...(record.transcript_meta ?? {}), edited: true, edited_at: nowIso() },
      extraction_meta: {
        ...meta,
        format: meta.format ?? "transcription",
        chars_total: text.length,
        truncated: false,
        has_timestamps: hasTimestamps,
        cues_count: cues.length,
        segments_total: segments.length,
      },
      status: record.analysis ? "extrait" : record.status,
      last_error: "",
    });
    const hadDerived = Boolean(updated.analysis || updated.proposal);
    const final = hadDerived ? await clearDerived(service, updated) : updated;
    return { transformation: final, cleared: hadDerived };
  });

export const getTransformationMediaUrl = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(80) }))
  .handler(async ({ data, context }) => {
    const { service, academy } = await studioContext(context);
    const record = await loadTransformation(service, academy.id, data.id);
    let fileUri = record.file_uri ?? "";
    let externalUrl = record.external_url ?? "";
    let mimeType = record.mime_type ?? "";
    let kind = record.media_meta?.kind ?? mediaKindOf(mimeType, "");
    let durationSec = record.media_meta?.duration_sec ?? null;
    if (record.resource_id) {
      const resource = await service.entities.StudioResource.get(record.resource_id).catch(() => null);
      if (!resource || resource.academy_id !== academy.id)
        throw Object.assign(new Error("Ressource introuvable dans cette académie"), { status: 404 });
      fileUri = resource.file_uri ?? "";
      externalUrl = resource.file_uri ? "" : resource.external_url ?? "";
      mimeType = resource.mime_type ?? "";
      kind = mediaKindOf(mimeType, resource.kind) || kind;
      durationSec = durationSec ?? (resource.duration_min ? Number(resource.duration_min) * 60 : null);
    }
    if (!kind) kind = String(mimeType).startsWith("video/") ? "video" : "audio";
    if (fileUri) {
      const signed = await service.integrations.Core.CreateFileSignedUrl({
        file_uri: fileUri,
        expires_in: 3600,
      });
      return {
        url: signed?.signed_url ?? "",
        kind,
        duration_sec: durationSec,
        external: false,
        expires_in: 3600,
      };
    }
    return { url: externalUrl, kind, duration_sec: durationSec, external: true, expires_in: 0 };
  });
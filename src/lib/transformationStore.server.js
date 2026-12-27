// Aides serveur partagées du Studio de transformation IA (jamais importées côté client).
import { MODEL_LABEL, TRANSFORM_LIMITS } from "@/lib/transformationEngine.server";
import {
  composeTranscriptText,
  normalizeCues,
  parseTimestampedText,
} from "@/lib/transformationShared";

export const page = (res) => (Array.isArray(res) ? res : res?.items ?? []);
export const nowIso = () => new Date().toISOString();
export const scoped = (academyId, query = {}) => ({ ...query, academy_id: academyId });

export async function loadTransformation(service, academyId, id) {
  const record = await service.entities.Transformation.get(id).catch(() => null);
  if (!record || record.academy_id !== academyId)
    throw Object.assign(new Error("Transformation introuvable dans cette académie"), {
      status: 404,
      code: "CROSS_ACADEMY",
    });
  return record;
}

export function assertNotDrafted(record) {
  if (record.draft_course_id)
    throw Object.assign(
      new Error(
        "Cette transformation a déjà été enregistrée en brouillon. Poursuivez votre travail dans l'éditeur de la formation."
      ),
      { status: 409, code: "ALREADY_DRAFTED" }
    );
}

export const bumpUsage = (usage, calls = 0, extra = {}) => ({
  ...(usage ?? {}),
  ai_calls: (Number(usage?.ai_calls) || 0) + calls,
  transcribed_sec: (Number(usage?.transcribed_sec) || 0) + (Number(extra.transcribed_sec) || 0),
  model: MODEL_LABEL,
  last_at: nowIso(),
});

// Verrou anti-double-clic : mise à jour conditionnelle atomique sur busy_claim.
// Un champ absent, nul ou vide est considéré comme libre ; un verrou plus vieux
// que 3 minutes est considéré comme abandonné (échec précédent).
const FREE_CLAIM = {
  $or: [{ busy_claim: { $exists: false } }, { busy_claim: null }, { busy_claim: "" }],
};

export async function acquireClaim(service, id, staleMs = 180000) {
  const token = nowIso();
  let res = await service.entities.Transformation.updateMany(
    { id, ...FREE_CLAIM },
    { $set: { busy_claim: token } }
  );
  if (Number(res?.updated) === 1) return token;
  const current = await service.entities.Transformation.get(id).catch(() => null);
  const prev = String(current?.busy_claim ?? "");
  if (prev && Date.now() - new Date(prev).getTime() > staleMs) {
    res = await service.entities.Transformation.updateMany(
      { id, busy_claim: prev },
      { $set: { busy_claim: token } }
    );
    if (Number(res?.updated) === 1) return token;
  }
  return "";
}

export async function releaseClaim(service, id, token) {
  if (!token) return;
  await service.entities
    .Transformation.updateMany({ id, busy_claim: token }, { $unset: { busy_claim: "" } })
    .catch(() => {});
}

export const mediaKindOf = (mime, kind) => {
  const m = String(mime ?? "").toLowerCase();
  const k = String(kind ?? "").toLowerCase();
  if (m.startsWith("video/")) return "video";
  if (m.startsWith("audio/")) return "audio";
  if (["video", "replay"].includes(k)) return "video";
  if (["audio", "podcast"].includes(k)) return "audio";
  return "";
};

export const GENERIC_NAMES = ["Texte collé", "Idée de formation", "Transcription collée"];

// Construit le texte + les repères temporels à partir d'une transcription fournie.
export function transcriptFromText(raw, source) {
  const full = String(raw ?? "")
    .replace(/\r\n/g, "\n")
    .trim();
  const text = full.slice(0, TRANSFORM_LIMITS.maxChars);
  const parsed = parseTimestampedText(text);
  const timed = parsed.some((c) => c.start != null);
  const cues = timed ? normalizeCues(parsed) : [];
  const finalText = timed ? composeTranscriptText(cues) : text;
  return {
    text: finalText,
    cues,
    hasTimestamps: timed,
    charsTotal: full.length,
    truncated: full.length > text.length,
    method:
      source === "srt" || source === "vtt"
        ? `fichier de sous-titres ${source.toUpperCase()} importé (repères temporels conservés)`
        : "transcription fournie par le coach",
  };
}

const snapshot = (label, proposal) => ({
  id: `v${Date.now()}${Math.floor(Math.random() * 1000)}`,
  at: nowIso(),
  label,
  proposal,
});

export const pushVersion = (versions, label, proposal) =>
  [...(versions ?? []), snapshot(label, proposal)].slice(-6);

// Une transcription modifiée après analyse invalide l'analyse et le programme dérivés.
export async function clearDerived(service, record) {
  if (!record.analysis && !record.proposal) return record;
  const versions = record.proposal
    ? pushVersion(record.versions, "Avant modification de la transcription", record.proposal)
    : record.versions ?? [];
  await service.entities.Transformation.updateMany(
    { id: record.id },
    {
      $unset: { analysis: "", proposal: "" },
      $set: { program_validated: false, status: "extrait", versions, last_error: "" },
    }
  );
  return await service.entities.Transformation.get(record.id);
}

export async function markError(service, id, error, extra = {}) {
  await service.entities.Transformation.update(id, {
    last_error: String(error?.message ?? "Échec du traitement"),
    ...extra,
  }).catch(() => {});
}
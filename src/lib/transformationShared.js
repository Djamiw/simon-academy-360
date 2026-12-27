// Constantes et utilitaires partagés entre le serveur et l'interface
// du Studio de transformation IA (aucun code serveur ici).

export const TRANSFORM_MAX_SEGMENTS = 6;
export const TRANSFORM_MAX_CHARS = 60000;
export const TRANSFORM_MAX_LESSONS_BATCH = 24;

export const SOURCE_LABELS = {
  document: "Document importé",
  mediatheque: "Ressource de la médiathèque",
  texte: "Texte collé",
  idee: "Idée de formation",
  audio: "Audio",
  video: "Vidéo",
  transcription: "Transcription fournie",
};

export const MEDIA_MAX_MB = 25; // limite du service de transcription intégré
export const MEDIA_ACCEPT =
  ".mp3,.wav,.m4a,.ogg,.oga,.webm,.mp4,.mpeg,.mpga,.flac,audio/*,video/mp4,video/webm";
export const MEDIA_FORMATS_LABEL = "MP3, WAV, M4A, OGG, OGA, WEBM, MP4, MPEG, MPGA, FLAC";
export const TRANSCRIPT_ACCEPT = ".srt,.vtt,.txt,text/vtt,text/plain,application/x-subrip";
export const TRANSCRIPT_MAX_CHARS = 60000;

export const STYLES = [
  { value: "auto", label: "L'IA recommande" },
  { value: "pratique", label: "Pratique et orienté action" },
  { value: "academique", label: "Académique" },
  { value: "immersif", label: "Immersif et inspirant" },
  { value: "participatif", label: "Participatif" },
  { value: "ludique", label: "Ludique" },
  { value: "coaching", label: "Coaching personnalisé" },
  { value: "cas", label: "Études de cas" },
  { value: "projet", label: "Apprentissage par projet" },
];
export const STYLE_LABELS = Object.fromEntries(STYLES.map((s) => [s.value, s.label]));

export const FORMATS = [
  { value: "en_ligne", label: "En ligne" },
  { value: "presentiel", label: "Présentiel" },
  { value: "hybride", label: "Hybride" },
];

export const EXERCISE_TYPES = [
  "QCM",
  "Vrai ou faux",
  "Questions ouvertes",
  "Exercice pratique",
  "Étude de cas",
  "Projet",
  "Jeu de rôle",
  "Débat",
];

export const MODES = [
  {
    value: "fidele",
    label: "Fidèle aux sources",
    hint: "L'IA utilise uniquement les connaissances du document et signale ce qui manque.",
  },
  {
    value: "enrichissement",
    label: "Enrichissement pédagogique",
    hint: "L'IA peut ajouter explications, analogies et exemples, signalés par « [Ajout IA] ».",
  },
];

export const DEFAULT_PARAMS = {
  audience: "",
  age_range: "",
  level: "",
  language: "Français",
  outcome: "",
  duration: "",
  modules_count: 2,
  lessons_count: 6,
  pace: "",
  format: "en_ligne",
  tone: "",
  style: "auto",
  context: "",
  exercise_types: [],
  evaluation: "",
  accessibility: "",
  mode: "fidele",
};

const clampInt = (v, min, max, fallback) => {
  const n = Math.round(Number(v));
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
};

export function normalizeParams(raw) {
  const p = { ...DEFAULT_PARAMS, ...(raw && typeof raw === "object" ? raw : {}) };
  const str = (v, max = 300) => String(v ?? "").trim().slice(0, max);
  return {
    audience: str(p.audience),
    age_range: str(p.age_range, 60),
    level: str(p.level, 120),
    language: str(p.language, 60) || "Français",
    outcome: str(p.outcome, 400),
    duration: str(p.duration, 60),
    modules_count: clampInt(p.modules_count, 1, 8, 2),
    lessons_count: clampInt(p.lessons_count, 1, 30, 6),
    pace: str(p.pace, 120),
    format: FORMATS.some((f) => f.value === p.format) ? p.format : "en_ligne",
    tone: str(p.tone, 120),
    style: STYLE_LABELS[p.style] ? p.style : "auto",
    context: str(p.context, 400),
    exercise_types: (Array.isArray(p.exercise_types) ? p.exercise_types : [])
      .map((x) => str(x, 80))
      .filter(Boolean)
      .slice(0, 8),
    evaluation: str(p.evaluation, 300),
    accessibility: str(p.accessibility, 300),
    mode: ["fidele", "enrichissement"].includes(p.mode) ? p.mode : "fidele",
  };
}

export const TRANSFORM_STATUS = {
  importé: { label: "Source importée", tone: "border-white/15 bg-white/5 text-mist/70" },
  extrait: { label: "Texte prêt", tone: "border-sky-400/30 bg-sky-400/10 text-sky-200" },
  analysé: { label: "Analyse terminée", tone: "border-sky-400/30 bg-sky-400/10 text-sky-200" },
  programme: { label: "En attente de validation", tone: "border-gold/40 bg-gold/10 text-gold" },
  validé: { label: "Programme validé", tone: "border-violet-400/40 bg-violet-400/10 text-violet-200" },
  leçons: { label: "Génération des leçons", tone: "border-violet-400/40 bg-violet-400/10 text-violet-200" },
  brouillon: { label: "Brouillon créé", tone: "border-emerald-400/40 bg-emerald-400/10 text-emerald-300" },
};

export const LESSON_TYPES = [
  { value: "texte", label: "Texte enrichi" },
  { value: "exercice", label: "Exercice" },
  { value: "etude_cas", label: "Étude de cas" },
  { value: "video", label: "Vidéo" },
  { value: "audio", label: "Audio" },
  { value: "pdf", label: "PDF" },
  { value: "ressource", label: "Ressource" },
];

export const formatBytes = (bytes = 0) => {
  if (!bytes) return "—";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} Ko`;
  return `${(bytes / 1024 / 1024).toFixed(1)} Mo`;
};

// ── Repères temporels, sous-titres et transcription ─────────────────────────

export const formatTimecode = (sec) => {
  const s = Math.max(0, Math.round(Number(sec) || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return h > 0
    ? `${h}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`
    : `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
};

export const formatDuration = (sec) => {
  const n = Math.round(Number(sec) || 0);
  if (!n) return "—";
  const m = Math.floor(n / 60);
  const s = n % 60;
  if (m >= 60) return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")} min`;
  return m ? `${m} min ${String(s).padStart(2, "0")} s` : `${s} s`;
};

export function parseTimestamp(raw) {
  const m = String(raw ?? "")
    .trim()
    .match(/(?:(\d{1,3}):)?(\d{1,2}):(\d{2})(?:[.,](\d{1,3}))?/);
  if (!m) return null;
  const h = Number(m[1] || 0);
  const mi = Number(m[2]);
  const s = Number(m[3]);
  const ms = Number(String(m[4] || "0").padEnd(3, "0"));
  const total = h * 3600 + mi * 60 + s + ms / 1000;
  return Number.isFinite(total) ? total : null;
}

// Fichiers SRT / VTT → liste de repères { start, end, text } (secondes).
export function parseSubtitleCues(raw) {
  const text = String(raw ?? "")
    .replace(/\r\n/g, "\n")
    .replace(/\uFEFF/g, "");
  const cues = [];
  for (const block of text.split(/\n{2,}/)) {
    const lines = block
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    if (!lines.length) continue;
    const timingIdx = lines.findIndex((l) => l.includes("-->"));
    if (timingIdx < 0) continue;
    const [startRaw, endRaw] = lines[timingIdx].split("-->");
    const start = parseTimestamp(startRaw);
    if (start == null) continue;
    const end = parseTimestamp(endRaw);
    const cueText = lines
      .slice(timingIdx + 1)
      .join(" ")
      .replace(/<[^>]+>/g, "")
      .replace(/\{\\[^}]+\}/g, "")
      .replace(/\s+/g, " ")
      .trim();
    if (!cueText) continue;
    cues.push({ start, end, text: cueText.slice(0, 2000) });
    if (cues.length >= 600) break;
  }
  return cues;
}

// Texte collé avec des repères [mm:ss] en début de ligne → repères conservés.
export function parseTimestampedText(raw) {
  const lines = String(raw ?? "")
    .replace(/\r\n/g, "\n")
    .split("\n");
  const cues = [];
  let current = null;
  const re = /^\s*\[(\d{1,2}(?::\d{2}){1,2})\]\s*(.*)$/;
  for (const line of lines) {
    const m = line.match(re);
    if (m) {
      if (current) cues.push(current);
      current = { start: parseTimestamp(m[1]), end: null, text: m[2].trim() };
    } else if (current) {
      if (line.trim()) current.text = `${current.text} ${line.trim()}`.trim();
    } else if (line.trim()) {
      cues.push({ start: null, end: null, text: line.trim() });
    }
  }
  if (current) cues.push(current);
  return cues.filter((c) => c.text).slice(0, 600);
}

export function normalizeCues(cues) {
  return (Array.isArray(cues) ? cues : [])
    .slice(0, 600)
    .map((c) => {
      const hasStart = c?.start !== null && c?.start !== "" && Number.isFinite(Number(c?.start));
      const hasEnd = c?.end !== null && c?.end !== "" && Number.isFinite(Number(c?.end));
      const start = hasStart ? Math.max(0, Number(c.start)) : null;
      let end = hasEnd ? Math.max(0, Number(c.end)) : null;
      if (end != null && start != null && end < start) end = start;
      const text = String(c?.text ?? "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 2000);
      return { start, end, text };
    })
    .filter((c) => c.text);
}

export function composeTranscriptText(cues) {
  return normalizeCues(cues)
    .map((c) => (c.start != null ? `[${formatTimecode(c.start)}] ${c.text}` : c.text))
    .join("\n");
}

// Passages manquants (trous entre repères) et passages incertains (marques d'hésitation).
export function transcriptWarnings(cues) {
  const list = normalizeCues(cues);
  const warnings = [];
  list.forEach((cue, i) => {
    if (/\binaudible\b|\[\?\]|\?\?\?|\[\.\.\.\]|\(\.\.\.\)|\(inaudible\)/i.test(cue.text)) {
      warnings.push({
        index: i,
        kind: "incertain",
        label: `Passage incertain${cue.start != null ? ` (repère ${formatTimecode(cue.start)})` : ""} : à vérifier`,
      });
    }
    const next = list[i + 1];
    if (cue.end != null && next?.start != null) {
      const gap = next.start - cue.end;
      if (gap >= 10) {
        warnings.push({
          index: i,
          kind: "manquant",
          label: `Passage manquant possible : ${Math.round(gap)} s sans parole entre ${formatTimecode(cue.end)} et ${formatTimecode(next.start)}`,
        });
      }
    }
  });
  return warnings;
}
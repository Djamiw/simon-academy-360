// Constantes et utilitaires partagés entre le serveur et l'interface
// du Studio de transformation IA (aucun code serveur ici).

export const TRANSFORM_MAX_SEGMENTS = 6;
export const TRANSFORM_MAX_CHARS = 60000;
export const TRANSFORM_MAX_LESSONS_BATCH = 24;

export const SOURCE_LABELS = {
  document: "Document importé",
  mediatheque: "Document de la médiathèque",
  texte: "Texte collé",
  idee: "Idée de formation",
};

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
  importé: { label: "Document importé", tone: "border-white/15 bg-white/5 text-mist/70" },
  extrait: { label: "Texte extrait", tone: "border-sky-400/30 bg-sky-400/10 text-sky-200" },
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
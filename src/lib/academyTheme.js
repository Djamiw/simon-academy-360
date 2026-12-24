// Moteur de thème partagé des académies (modèle graphique « Prestige »).
//
// Une seule source de vérité : les composants d'accueil de Simon Academy lisent
// leurs couleurs et typographies dans des variables CSS (--ac-*). Sans académie
// active, ces variables valent exactement l'identité Simon Academy (index.css),
// donc la page d'accueil d'origine reste identique au pixel. Une autre académie
// surcharge les mêmes variables dans son propre conteneur : mêmes composants,
// même qualité de rendu, aucune donnée partagée entre académies.

export const DEFAULT_ACADEMY_SLUG = "simon-academy";
export const DEFAULT_TEMPLATE_ID = "prestige";

export const TEMPLATES = [
  {
    id: "prestige",
    label: "Prestige",
    description: "Photographies immersives, typographie éditoriale, dégradés profonds.",
    available: true,
  },
  { id: "innovation", label: "Innovation", description: "Modèle à venir", available: false },
  { id: "excellence", label: "Excellence", description: "Modèle à venir", available: false },
  { id: "inspiration", label: "Inspiration", description: "Modèle à venir", available: false },
  { id: "executive", label: "Executive", description: "Modèle à venir", available: false },
];

export const FONT_PAIRS = [
  {
    id: "playfair-manrope",
    label: "Playfair Display + Manrope",
    heading: "Playfair Display",
    body: "Manrope",
    description: "Éditorial et chaleureux — signature Simon Academy.",
  },
  {
    id: "cormorant-inter",
    label: "Cormorant Garamond + Inter",
    heading: "Cormorant Garamond",
    body: "Inter",
    description: "Littéraire et sobre.",
  },
  {
    id: "dmserif-dmsans",
    label: "DM Serif Display + DM Sans",
    heading: "DM Serif Display",
    body: "DM Sans",
    description: "Affirmé et contemporain.",
  },
  {
    id: "jakarta-inter",
    label: "Plus Jakarta Sans + Inter",
    heading: "Plus Jakarta Sans",
    body: "Inter",
    description: "Moderne et institutionnel.",
  },
];

export const FONT_FAMILIES = [
  "Playfair Display",
  "Cormorant Garamond",
  "DM Serif Display",
  "Plus Jakarta Sans",
  "Manrope",
  "Inter",
  "DM Sans",
  "Georgia",
];

export const SECTION_CATALOG = [
  { key: "hero", label: "Section principale", fixed: true },
  { key: "courses", label: "Formations" },
  { key: "event", label: "Conférence à la une" },
  { key: "coach", label: "Le coach" },
  { key: "audience", label: "Pour qui ?" },
  { key: "library", label: "Bibliothèque" },
  { key: "podcasts", label: "Podcasts" },
  { key: "paths", label: "Parcours" },
  { key: "faq", label: "Questions fréquentes" },
  { key: "cta", label: "Appel à l'action" },
];

export const SECTION_KEYS = SECTION_CATALOG.map((s) => s.key);
export const DEFAULT_SECTION_ORDER = SECTION_KEYS;

// Routes réelles de l'académie de référence (Simon Academy).
export const ACADEMY_ROUTES = {
  home: "/",
  formations: "/formations",
  conferences: "/conferences",
  bibliotheque: "/bibliotheque",
  live: "/live",
  apropos: "/a-propos",
  rejoindre: "/rejoindre",
  demo: "/demo",
  login: "/login",
};

// Ancres de la vitrine /a/<slug> pour les autres académies : un visiteur ne
// quitte jamais l'académie qu'il consulte.
export const ACADEMY_ANCHORS = {
  home: "accueil",
  formations: "formations",
  conferences: "evenements",
  bibliotheque: "bibliotheque",
  podcasts: "podcasts",
  parcours: "parcours",
  faq: "faq",
  rejoindre: "rejoindre",
  apropos: "coach",
};

// ── Couleurs ────────────────────────────────────────────────────────────────
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

export function hexToRgb(hex) {
  let h = String(hex ?? "").trim().replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  if (!/^[0-9a-fA-F]{6}$/.test(h)) return null;
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

export function rgbToHex([r, g, b]) {
  return `#${[r, g, b].map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, "0")).join("")}`;
}

export function channels(hex) {
  const rgb = hexToRgb(hex) ?? [0, 0, 0];
  return `${rgb[0]} ${rgb[1]} ${rgb[2]}`;
}

export function withAlpha(hex, alpha) {
  const rgb = hexToRgb(hex);
  if (!rgb) return hex;
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`;
}

// Mélange : weightA = part de `a` (0..1).
export function mix(a, b, weightA) {
  const ra = hexToRgb(a);
  const rb = hexToRgb(b);
  if (!ra || !rb) return a;
  return rgbToHex(ra.map((v, i) => v * weightA + rb[i] * (1 - weightA)));
}

// amount > 0 éclaircit vers le blanc, amount < 0 assombrit vers le noir.
export function shade(hex, amount) {
  const rgb = hexToRgb(hex);
  if (!rgb) return hex;
  const target = amount < 0 ? 0 : 255;
  const p = Math.abs(amount);
  return rgbToHex(rgb.map((v) => v + (target - v) * p));
}

export function luminance(hex) {
  const rgb = hexToRgb(hex);
  if (!rgb) return 0;
  const [r, g, b] = rgb.map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

const validColor = (value, fallback) => (hexToRgb(value) ? value : fallback);

export function buildPalette(academy = {}) {
  const bg = validColor(academy.background_color, "#091612");
  const fg = validColor(academy.text_color, "#FAF6EB");
  const accent = validColor(academy.primary_color || academy.accent_color, "#F1C67F");
  const isLight = luminance(bg) > 0.5;
  const surface = validColor(academy.secondary_color, isLight ? shade(bg, -0.04) : shade(bg, 0.06));
  return {
    bg,
    deep: shade(bg, isLight ? 0.3 : -0.28),
    surface,
    surface2: mix(surface, accent, isLight ? 0.9 : 0.86),
    accent,
    accentSoft: shade(accent, 0.28),
    accentDeep: shade(accent, -0.22),
    fg,
    muted: mix(fg, bg, 0.68),
    isLight,
  };
}

// ── Réglages normalisés ─────────────────────────────────────────────────────
const num = (value, fallback) => (Number.isFinite(Number(value)) ? Number(value) : fallback);
const str = (value) => (typeof value === "string" ? value.trim() : "");

export function normalizeMedia(academy = {}) {
  const raw = academy.media_settings && typeof academy.media_settings === "object" ? academy.media_settings : {};
  const slot = (key, fallbackUrl, defaults = {}) => {
    const item = raw[key] && typeof raw[key] === "object" ? raw[key] : {};
    const focalX = num(item.focal_x, defaults.focal_x ?? 0.5);
    const focalY = num(item.focal_y, defaults.focal_y ?? 0.5);
    return {
      url: str(item.url) || str(fallbackUrl) || "",
      alt: str(item.alt),
      focal_x: clamp(focalX, 0, 1),
      focal_y: clamp(focalY, 0, 1),
      mobile_focal_x: clamp(num(item.mobile_focal_x, focalX), 0, 1),
      mobile_focal_y: clamp(num(item.mobile_focal_y, focalY), 0, 1),
      zoom: clamp(num(item.zoom, 1), 1, 1.6),
      brightness: clamp(num(item.brightness, 1), 0.5, 1.4),
      gradient: clamp(num(item.gradient, defaults.gradient ?? 0.85), 0.2, 1),
    };
  };
  return {
    cover: slot("cover", academy.cover_image_url, { focal_x: 0.65, focal_y: 0.42, gradient: 0.85 }),
    coach: slot("coach", academy.coach_photo_url, { focal_x: 0.5, focal_y: 0.28, gradient: 0.55 }),
    logo: slot("logo", academy.logo_url, {}),
    secondary: slot("secondary", academy.secondary_photo_url, { focal_x: 0.5, focal_y: 0.5 }),
  };
}

export function normalizeFonts(academy = {}) {
  const typo = academy.typography_settings && typeof academy.typography_settings === "object" ? academy.typography_settings : {};
  const heading = str(typo.heading) || str(academy.heading_font) || "Playfair Display";
  const body = str(typo.body) || str(academy.body_font) || "Manrope";
  return { heading, body, pair: str(typo.pair) || "" };
}

export function normalizeSections(academy = {}) {
  const rawOrder = Array.isArray(academy.section_order) ? academy.section_order.filter((k) => SECTION_KEYS.includes(k)) : [];
  const order = [...new Set([...rawOrder, ...DEFAULT_SECTION_ORDER])];
  const visibility =
    academy.section_visibility && typeof academy.section_visibility === "object" && !Array.isArray(academy.section_visibility)
      ? academy.section_visibility
      : {};
  return order.map((key) => ({
    key,
    label: SECTION_CATALOG.find((s) => s.key === key)?.label ?? key,
    fixed: key === "hero",
    visible: visibility[key] !== false,
  }));
}

export function normalizeHero(academy = {}) {
  const raw = academy.hero_settings && typeof academy.hero_settings === "object" ? academy.hero_settings : {};
  return {
    eyebrow: str(raw.eyebrow),
    title: str(raw.title),
    accent: str(raw.accent),
    subtitle: str(raw.subtitle),
    primary_label: str(raw.primary_label),
    secondary_label: str(raw.secondary_label),
    video_url: str(raw.video_url),
  };
}

export function normalizeAcademyTheme(academy = {}) {
  const templateId = TEMPLATES.find((t) => t.id === academy.template_id && t.available)?.id ?? DEFAULT_TEMPLATE_ID;
  return {
    templateId,
    palette: buildPalette(academy),
    fonts: normalizeFonts(academy),
    media: normalizeMedia(academy),
    sections: normalizeSections(academy),
    hero: normalizeHero(academy),
  };
}

export function themeCssVars(theme) {
  const p = theme.palette;
  const quote = (family) => `"${family}", Georgia, serif`;
  const bodyFamily = `"${theme.fonts.body}", ui-sans-serif, system-ui, sans-serif`;
  return {
    "--ac-bg": channels(p.bg),
    "--ac-deep": channels(p.deep),
    "--ac-surface": channels(p.surface),
    "--ac-surface-2": channels(p.surface2),
    "--ac-accent": channels(p.accent),
    "--ac-accent-soft": channels(p.accentSoft),
    "--ac-accent-deep": channels(p.accentDeep),
    "--ac-fg": channels(p.fg),
    "--ac-muted": channels(p.muted),
    "--ac-font-display": quote(theme.fonts.heading),
    "--ac-font-body": bodyFamily,
  };
}

// ── Textes de la page d'accueil ─────────────────────────────────────────────
// Simon Academy garde ses textes validés ; une autre académie reçoit des
// formulations neutres, alimentées uniquement par ses propres contenus.
export function splitTagline(tagline, name) {
  const text = str(tagline) || str(name);
  const idx = text.indexOf(",");
  if (idx > 0 && idx < text.length - 1) {
    const after = text.slice(idx + 1).trim();
    // Un accent italique trop long alourdirait le titre : on garde le slogan entier.
    if (after.length <= 42) {
      return { title: text.slice(0, idx + 1), accent: after };
    }
  }
  return { title: text, accent: "" };
}

export function homeCopy(academy = {}, isDefault = false) {
  if (isDefault) {
    return {
      hero: {
        eyebrow: "Académie de transformation · Ouagadougou",
        title: "De l'inspiration",
        accent: "à l'action.",
        subtitle:
          "Découvrez votre potentiel, développez vos compétences et transformez vos ambitions en réalisations concrètes.",
        primary_label: "Trouver mon parcours",
        secondary_label: "Découvrir les conférences",
        video_label: "Voir la présentation",
      },
      courses: {
        eyebrow: "Les formations populaires",
        title: "Ce que les autres",
        accent: "ont choisi.",
        description:
          "Des parcours conçus pour produire un résultat mesurable, pas seulement de l'inspiration.",
        cta: "Tout le catalogue",
      },
      coach: {
        eyebrow: "Le coach",
        title: "Simon Ouédraogo,",
        accent: "artisan de potentiels.",
        cta: "Découvrir son parcours",
      },
      audience: {
        eyebrow: "Pour qui ?",
        title: "Quatre points de départ,",
        accent: "une même exigence.",
        description:
          "L'académie accueille des profils très différents, mais un seul type de personne : celle qui décide d'agir.",
      },
      library: { eyebrow: "La bibliothèque", title: "Les livres", accent: "du coach.", cta: "Explorer la bibliothèque" },
      podcasts: { eyebrow: "Podcasts récents", title: "Écoutez,", accent: "partout.", cta: "Tous les épisodes" },
      paths: {
        eyebrow: "Parcours de transformation",
        title: "Choisissez votre",
        accent: "métamorphose.",
        description:
          "Chaque parcours combine formations, défis quotidiens et accompagnement du mentor IA.",
      },
      faq: { eyebrow: "Questions fréquentes", title: "Tout ce que vous", accent: "voulez savoir." },
      cta: {
        title: "La meilleure version de vous",
        accent: "commence aujourd'hui.",
        description:
          "Rejoignez l'académie, faites votre diagnostic et recevez un parcours adapté à votre situation réelle.",
        primary_label: "Rejoindre l'académie",
        secondary_label: "Voir les espaces de démonstration",
      },
    };
  }

  const tag = splitTagline(academy.tagline, academy.name);
  const place = [academy.city, academy.country].filter(Boolean).join(", ");
  const eyebrowParts = [academy.sector || "Académie", academy.city].filter(Boolean);
  return {
    hero: {
      eyebrow: eyebrowParts.join(" · ") || "Académie",
      title: tag.title,
      accent: tag.accent,
      subtitle: str(academy.description) || place,
      primary_label: "",
      secondary_label: "",
      video_label: "Voir la présentation",
    },
    courses: {
      eyebrow: "Les formations",
      title: "Ce que vous pouvez",
      accent: "apprendre.",
      description: "",
      cta: "Voir toutes les formations",
    },
    coach: {
      eyebrow: "Votre accompagnant",
      title: str(academy.coach_name) ? `${academy.coach_name},` : "",
      accent: "votre guide.",
      cta: "",
    },
    audience: { eyebrow: "Pour qui ?", title: "", accent: "", description: "" },
    library: { eyebrow: "La bibliothèque", title: "Les ressources", accent: "de l'académie.", cta: "Explorer la bibliothèque" },
    podcasts: { eyebrow: "Podcasts", title: "Écoutez,", accent: "partout.", cta: "Tous les épisodes" },
    paths: {
      eyebrow: "Parcours guidés",
      title: "Choisissez votre",
      accent: "parcours.",
      description: "",
    },
    faq: { eyebrow: "Questions fréquentes", title: "Tout ce que vous", accent: "voulez savoir." },
    cta: {
      title: `Rejoignez ${academy.name || "l'académie"},`,
      accent: "dès aujourd'hui.",
      description: str(academy.tagline) || "",
      primary_label: "Nous contacter",
      secondary_label: "",
    },
  };
}

// Réglages par défaut du modèle Prestige (utilisés par la migration douce).
export function prestigeDefaults(academy = {}) {
  const media = normalizeMedia(academy);
  return {
    template_id: DEFAULT_TEMPLATE_ID,
    section_order: DEFAULT_SECTION_ORDER,
    section_visibility: Object.fromEntries(DEFAULT_SECTION_ORDER.map((k) => [k, true])),
    typography_settings: {
      pair: FONT_PAIRS.find((p) => p.heading === (academy.heading_font || "Playfair Display"))?.id ?? "playfair-manrope",
      heading: academy.heading_font || "Playfair Display",
      body: academy.body_font || "Manrope",
    },
    media_settings: {
      cover: { ...media.cover },
      coach: { ...media.coach },
      logo: { ...media.logo },
      secondary: { ...media.secondary },
    },
  };
}
export const fcfa = (value) =>
  `${Number(value || 0).toLocaleString("fr-FR", { maximumFractionDigits: 0 })} FCFA`;

export const shortDate = (iso) => {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
};

export const shortDay = (iso) => {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });
};

export const greeting = (date = new Date()) => {
  const h = date.getHours();
  if (h < 12) return "Bonjour";
  if (h < 18) return "Bon après-midi";
  return "Bonsoir";
};

export const initials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

export const makeCode = (prefix = "SA") => {
  const raw =
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID().replace(/-/g, "")
      : Math.random().toString(36).slice(2) + Date.now().toString(36);
  return `${prefix}-${raw.slice(0, 4).toUpperCase()}-${raw.slice(4, 8).toUpperCase()}`;
};

// Prix effectif d'une formation : tarif promotionnel s'il est actif, sinon tarif normal.
export const effectiveCoursePrice = (course) => {
  if (!course) return 0;
  const base = Number(course.price_fcfa) || 0;
  const promo = Number(course.promo_price_fcfa) || 0;
  if (promo <= 0 || promo >= base) return base;
  const now = Date.now();
  const start = course.promo_start ? new Date(course.promo_start).getTime() : 0;
  const endRaw = course.promo_end ? String(course.promo_end) : "";
  const end = endRaw
    ? new Date(/^\d{4}-\d{2}-\d{2}$/.test(endRaw) ? `${endRaw}T23:59:59` : endRaw).getTime()
    : 0;
  if (start && now < start) return base;
  if (end && now > end) return base;
  return promo;
};
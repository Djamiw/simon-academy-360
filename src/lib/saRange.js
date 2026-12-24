// Plages de dates proposées dans l'espace super administrateur.
export const RANGE_OPTIONS = [
  { key: "today", label: "Aujourd'hui" },
  { key: "7d", label: "7 derniers jours" },
  { key: "30d", label: "30 derniers jours" },
  { key: "3m", label: "3 derniers mois" },
  { key: "12m", label: "12 derniers mois" },
  { key: "custom", label: "Période personnalisée" },
];

export function rangeFor(key, custom = {}) {
  const now = new Date();
  const end = new Date(now);
  if (key === "today") {
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    return { from: start.toISOString(), to: end.toISOString() };
  }
  if (key === "7d") return { from: new Date(now.getTime() - 7 * 864e5).toISOString(), to: end.toISOString() };
  if (key === "30d") return { from: new Date(now.getTime() - 30 * 864e5).toISOString(), to: end.toISOString() };
  if (key === "3m") return { from: new Date(now.getTime() - 92 * 864e5).toISOString(), to: end.toISOString() };
  if (key === "custom" && custom.from && custom.to) {
    return {
      from: new Date(`${custom.from}T00:00:00Z`).toISOString(),
      to: new Date(`${custom.to}T23:59:59Z`).toISOString(),
    };
  }
  return { from: new Date(now.getTime() - 365 * 864e5).toISOString(), to: end.toISOString() };
}
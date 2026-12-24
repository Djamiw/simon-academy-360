// Données de DÉMONSTRATION de l'espace MentorIA — entièrement fictives.
// Utilisées uniquement lorsque le mode démonstration est activé dans l'interface :
// elles ne sont jamais enregistrées en base et ne modifient aucune statistique réelle.
import { fcfa } from "@/lib/format";

export const DEMO_ACADEMIES = [
  { name: "Simon Academy 360°", plan: "Premium", country: "Burkina Faso", city: "Ouagadougou", status: "active", mrr: 150000, students: 412, courses: 9, ai: 4200, quota: 6000, color: "#F1C67F" },
  { name: "Horizon Academy", plan: "Professionnel", country: "Côte d'Ivoire", city: "Abidjan", status: "active", mrr: 75000, students: 187, courses: 6, ai: 980, quota: 1500, color: "#7C3AED" },
  { name: "Leadership Excellence", plan: "Professionnel", country: "Sénégal", city: "Dakar", status: "essai", mrr: 0, students: 54, courses: 4, ai: 310, quota: 1500, color: "#3B82F6" },
  { name: "Digital Skills Academy", plan: "Essentiel", country: "Mali", city: "Bamako", status: "active", mrr: 30000, students: 96, courses: 3, ai: 220, quota: 300, color: "#10B981" },
  { name: "Business Africa Academy", plan: "Premium", country: "Togo", city: "Lomé", status: "retard", mrr: 150000, students: 305, courses: 8, ai: 5100, quota: 6000, color: "#F59E0B" },
];

const MONTHS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];

export function buildDemoMetrics() {
  const mrr = DEMO_ACADEMIES.filter((a) => a.status === "active").reduce((s, a) => s + a.mrr, 0);
  const costs = 145000;
  return {
    demo: true,
    generated_at: new Date().toISOString(),
    counts: {
      academies_total: DEMO_ACADEMIES.length,
      active: DEMO_ACADEMIES.filter((a) => a.status === "active").length,
      trial: 1,
      suspended: 0,
      late: 1,
      draft: 1,
      demo: 0,
      archived: 0,
      students_total: DEMO_ACADEMIES.reduce((s, a) => s + a.students, 0),
      coaches: 5,
      collaborators: 11,
      courses_total: DEMO_ACADEMIES.reduce((s, a) => s + a.courses, 0),
      ai_requests: DEMO_ACADEMIES.reduce((s, a) => s + a.ai, 0),
      ai_quota: DEMO_ACADEMIES.reduce((s, a) => s + a.quota, 0),
      ai_percent: 57,
      new_academies: 1,
      new_students: 41,
    },
    finance: {
      mrr,
      arr: mrr * 12,
      setup_revenue: 120000,
      extra_revenue: 45000,
      billed: mrr,
      collected: mrr - 150000,
      unpaid_count: 1,
      unpaid_amount: 150000,
      costs_range: costs,
      costs_total: costs * 6,
      ai_costs: 72000,
      margin_month: mrr - costs,
      margin_rate: Math.round(((mrr - costs) / mrr) * 100),
      has_costs: true,
      has_revenue: true,
    },
    expiring: [
      { id: "d1", academy_name: "Leadership Excellence", plan_name: "Professionnel", status: "essai", date: new Date(Date.now() + 5 * 864e5).toISOString(), amount_fcfa: 75000 },
      { id: "d2", academy_name: "Digital Skills Academy", plan_name: "Essentiel", status: "active", date: new Date(Date.now() + 12 * 864e5).toISOString(), amount_fcfa: 30000 },
    ],
    revenueSeries: MONTHS.map((m, i) => ({ mois: m, abonnements: 180000 + i * 22000, mise_en_service: i % 4 === 0 ? 90000 : 0 })),
    academiesGrowth: MONTHS.map((m, i) => ({ mois: m, academies: Math.max(1, Math.round(1 + i * 0.4)) })),
    studentsGrowth: MONTHS.map((m, i) => ({ mois: m, etudiants: 120 + i * 86 })),
    planSplit: [
      { name: "Premium", value: 2 },
      { name: "Professionnel", value: 2 },
      { name: "Essentiel", value: 1 },
    ],
    geoSplit: [
      { name: "Burkina Faso", value: 1 },
      { name: "Côte d'Ivoire", value: 1 },
      { name: "Sénégal", value: 1 },
      { name: "Mali", value: 1 },
      { name: "Togo", value: 1 },
    ],
    aiPerAcademy: DEMO_ACADEMIES.map((a) => ({
      name: a.name,
      requetes: a.ai,
      quota: a.quota,
      pourcentage: Math.round((a.ai / a.quota) * 100),
    })).sort((a, b) => b.requetes - a.requetes),
    expenseSeries: MONTHS.map((m, i) => ({ mois: m, depenses: 90000 + i * 9000 })),
    churnRate: 12,
    revenuePerAcademy: DEMO_ACADEMIES.map((a, i) => ({
      id: `demo-${i}`,
      name: a.name,
      plan_name: a.plan,
      status: a.status,
      students: a.students,
      ai_used: a.ai,
      mrr: a.status === "active" ? a.mrr : 0,
      estimated_cost: 18000 + i * 4000,
    })),
  };
}

// Réponses de démonstration de MentorIA Executive (aucun appel IA payant).
export function demoAnswer(question) {
  const m = buildDemoMetrics();
  const q = String(question).toLowerCase();
  if (q.includes("actives") || q.includes("combien d'acad")) {
    return `Données de démonstration — ${m.counts.academies_total} académies sont enregistrées, dont ${m.counts.active} actives, 1 en essai et 1 en retard de paiement. Aucune action n'est déclenchée en mode démonstration.`;
  }
  if (q.includes("mrr") || q.includes("récurrent") || q.includes("chiffre")) {
    return `Données de démonstration — le MRR est de ${fcfa(m.finance.mrr)} et l'ARR de ${fcfa(m.finance.arr)}. Un abonnement de ${fcfa(m.finance.unpaid_amount)} est en retard de paiement.`;
  }
  if (q.includes("échéance") || q.includes("echeance") || q.includes("renouvel")) {
    return `Données de démonstration — ${m.expiring.map((e) => `${e.academy_name} (${e.plan_name}) le ${String(e.date).slice(0, 10)}`).join(" ; ")} arrivent à échéance dans les 30 jours.`;
  }
  if (q.includes("impay") || q.includes("retard")) {
    return `Données de démonstration — 1 académie présente un paiement en retard pour ${fcfa(m.finance.unpaid_amount)} (Business Africa Academy, formule Premium).`;
  }
  if (q.includes("ia") || q.includes("consomme")) {
    return `Données de démonstration — Business Africa Academy consomme le plus de ressources IA (5 100 requêtes sur un quota de 6 000, soit 85 %). Une alerte à 90 % est recommandée.`;
  }
  if (q.includes("rentabilit") || q.includes("marge")) {
    return `Données de démonstration — marge mensuelle estimée : ${fcfa(m.finance.margin_month)} (${m.finance.margin_rate} %) pour des coûts opérationnels renseignés de ${fcfa(m.finance.costs_range)}.`;
  }
  return `Données de démonstration — synthèse : ${m.counts.academies_total} académies (${m.counts.active} actives), ${m.counts.students_total} étudiants, MRR ${fcfa(m.finance.mrr)}, ARR ${fcfa(m.finance.arr)}, ${m.counts.ai_requests} requêtes IA sur un quota de ${m.counts.ai_quota}. Activez le mode réel pour interroger les données de l'entreprise.`;
}
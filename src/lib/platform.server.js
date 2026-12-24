// Logique serveur de la plateforme propriétaire MentorIA.
// Toutes les fonctions de ce fichier sont appelées côté serveur uniquement,
// après vérification de l'accès super administrateur (requirePlatformOwner).

const page = (res) => (Array.isArray(res) ? res : res?.items ?? []);
const sum = (arr, pick) => arr.reduce((s, x) => s + (Number(pick(x)) || 0), 0);
const monthKey = (iso) => (iso ? String(iso).slice(0, 7) : "");

export const DEFAULT_PLANS = [
  {
    code: "essentiel",
    name: "Essentiel",
    description: "L'essentiel pour lancer son académie en ligne.",
    monthly_price_fcfa: 30000,
    yearly_price_fcfa: 300000,
    setup_fee_fcfa: 0,
    trial_days: 14,
    max_students: 100,
    max_collaborators: 2,
    ai_quota: 300,
    storage_quota: 2,
    modules: ["vitrine", "formations", "bibliotheque", "mentor"],
    highlights: ["Formations en ligne", "Bibliothèque", "Mentor IA (quota limité)"],
    is_active: true,
    is_custom: false,
    order: 1,
  },
  {
    code: "professionnel",
    name: "Professionnel",
    description: "Pour une académie établie avec événements et équipe.",
    monthly_price_fcfa: 75000,
    yearly_price_fcfa: 750000,
    setup_fee_fcfa: 0,
    trial_days: 14,
    max_students: 500,
    max_collaborators: 10,
    ai_quota: 1500,
    storage_quota: 20,
    modules: [
      "vitrine", "formations", "campus", "diagnostic", "parcours", "mentor", "agents",
      "bibliotheque", "podcasts", "livres", "conferences", "billetterie", "lives",
      "coaching", "agenda", "crm", "collaborateurs", "certificats", "analytique",
    ],
    highlights: ["Mentor IA", "Agents IA sélectionnés", "CRM", "Billetterie", "Gestion pédagogique"],
    is_active: true,
    is_custom: false,
    order: 2,
  },
  {
    code: "premium",
    name: "Premium",
    description: "Tous les modules, personnalisation avancée et support prioritaire.",
    monthly_price_fcfa: 150000,
    yearly_price_fcfa: 1500000,
    setup_fee_fcfa: 0,
    trial_days: 30,
    max_students: 2000,
    max_collaborators: 30,
    ai_quota: 6000,
    storage_quota: 100,
    modules: [
      "vitrine", "formations", "campus", "diagnostic", "parcours", "mentor", "agents",
      "bibliotheque", "podcasts", "livres", "conferences", "billetterie", "lives",
      "coaching", "agenda", "crm", "finance", "collaborateurs", "certificats",
      "communaute", "analytique", "marque_blanche", "domaine_personnalise",
    ],
    highlights: ["Tous les modules", "Personnalisation avancée", "Analyse pédagogique", "Assistants IA avancés", "Support prioritaire"],
    is_active: true,
    is_custom: false,
    order: 3,
  },
];

// Cache mémoire de courte durée (par instance serveur) : les réglages de la
// plateforme et le catalogue d'offres étaient relus à chaque appel serveur, ce
// qui consommait le quota de lectures d'entités (70 / 60 s par appelant).
const CACHE_TTL = 15_000;
let settingsCache = null;
let plansCache = null;

export function invalidateSettingsCache() {
  settingsCache = null;
}

export function invalidatePlansCache() {
  plansCache = null;
}

export async function getSettings(service, { fresh = false } = {}) {
  if (!fresh && settingsCache && Date.now() - settingsCache.at < CACHE_TTL) return settingsCache.value;
  const rows = page(await service.entities.PlatformSettings.list({ limit: 1 }));
  const value = rows[0] ?? null;
  settingsCache = { at: Date.now(), value };
  return value;
}

export async function ensurePlans(service) {
  if (plansCache && Date.now() - plansCache.at < CACHE_TTL) return plansCache.value;
  const existing = page(await service.entities.SubscriptionPlan.list({ limit: 100 }));
  if (existing.length > 0) {
    plansCache = { at: Date.now(), value: existing };
    return existing;
  }
  const created = [];
  for (const plan of DEFAULT_PLANS) {
    created.push(await service.entities.SubscriptionPlan.create(plan));
  }
  plansCache = { at: Date.now(), value: created };
  return created;
}

export async function logActivity(service, actor, { action, target_type, academy, details }) {
  await service.entities.ActivityLog.create({
    actor_email: actor?.email ?? "",
    actor_name: actor?.full_name ?? "",
    action,
    target_type,
    academy_id: academy?.id ?? "",
    academy_name: academy?.name ?? "",
    details: details ? String(details).slice(0, 600) : "",
    date: new Date().toISOString(),
  });
}

export function slugify(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50) || "academie";
}

export async function uniqueSlug(service, base, excludeId) {
  const root = slugify(base);
  let candidate = root;
  for (let i = 1; i < 60; i += 1) {
    const rows = page(await service.entities.Academy.filter({ slug: candidate }, { limit: 1 }));
    const hit = rows[0];
    if (!hit || hit.id === excludeId) return candidate;
    candidate = `${root}-${i + 1}`;
  }
  return `${root}-${Date.now().toString(36)}`;
}

export const addDays = (date, days) => {
  const d = new Date(date);
  d.setUTCDate(d.getUTCDate() + Number(days || 0));
  return d.toISOString();
};

export const monthlyOf = (sub) => {
  const net = (Number(sub.amount_fcfa) || 0) * (1 - (Number(sub.discount_percent) || 0) / 100);
  return sub.billing_cycle === "annuel" ? net / 12 : net;
};

// Indicateurs déterministes de l'entreprise SaaS MentorIA.
// Aucune donnée d'académie cliente (revenus propres des académies, journaux,
// conversations) n'entre dans ces calculs.
export async function buildPlatformMetrics(service, { from, to } = {}) {
  const now = new Date();
  const start = from ? new Date(from) : new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11, 1));
  const end = to ? new Date(to) : now;
  const inRange = (iso) => {
    if (!iso) return false;
    const t = new Date(iso).getTime();
    return t >= start.getTime() && t <= end.getTime();
  };

  const [academiesRes, subsRes, plansRes, expensesRes, studentsRes, membersRes, coursesRes, aiRes] =
    await Promise.all([
      service.entities.Academy.list({ limit: 300 }),
      service.entities.AcademySubscription.list({ limit: 500 }),
      service.entities.SubscriptionPlan.list({ limit: 100 }),
      service.entities.PlatformExpense.list({ limit: 500 }),
      service.entities.StudentProfile.list({ limit: 2000 }),
      service.entities.AcademyMembership.list({ limit: 1000 }),
      service.entities.Course.list({ limit: 1000 }),
      service.entities.AIUsageLog.list({ limit: 3000 }),
    ]);

  const academies = page(academiesRes);
  const subs = page(subsRes);
  const plans = page(plansRes);
  const expenses = page(expensesRes);
  const students = page(studentsRes);
  const members = page(membersRes);
  const courses = page(coursesRes);
  const aiLogs = page(aiRes);

  const byStatus = (s) => academies.filter((a) => a.status === s).length;
  const activeSubs = subs.filter((s) => s.status === "active");
  const trialSubs = subs.filter((s) => s.status === "essai");
  const lateSubs = subs.filter((s) => s.status === "retard");

  const mrr = sum(activeSubs, monthlyOf);
  const arr = mrr * 12;
  const setupRevenue = sum(subs.filter((s) => inRange(s.started_at)), (s) => s.setup_fee_fcfa);

  const monthlyCosts = sum(
    expenses.filter((e) => inRange(e.date)),
    (e) => e.amount_fcfa
  );
  const costsAllTime = sum(expenses, (e) => e.amount_fcfa);
  const aiCosts = sum(expenses.filter((e) => e.category === "ia"), (e) => e.amount_fcfa);

  const horizon = addDays(now, 30);
  const expiring = subs
    .filter((s) => ["active", "essai"].includes(s.status))
    .filter((s) => {
      const d = s.renewal_date || s.trial_end_date;
      return d && new Date(d).getTime() >= now.getTime() && new Date(d).getTime() <= new Date(horizon).getTime();
    })
    .map((s) => {
      const academy = academies.find((a) => a.id === s.academy_id);
      return {
        id: s.id,
        academy_name: academy?.name ?? "Académie",
        plan_name: s.plan_name,
        status: s.status,
        date: s.renewal_date || s.trial_end_date,
        amount_fcfa: s.amount_fcfa ?? 0,
      };
    })
    .sort((a, b) => String(a.date).localeCompare(String(b.date)));

  const aiLogsInRange = aiLogs.filter((l) => inRange(l.date || l.at));
  const aiByAcademy = {};
  aiLogsInRange.filter((l) => l.status === "ok").forEach((l) => {
    aiByAcademy[l.academy_id] = (aiByAcademy[l.academy_id] ?? 0) + 1;
  });
  const aiQuotaTotal = sum(academies.filter((a) => a.status !== "archivée"), (a) => a.ai_monthly_quota);
  const aiUsedTotal = Object.values(aiByAcademy).reduce((s, v) => s + v, 0);

  // Séries mensuelles (12 derniers mois).
  const months = [];
  for (let i = 11; i >= 0; i -= 1) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    months.push(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`);
  }
  const labelOf = (m) =>
    new Date(`${m}-01T00:00:00Z`).toLocaleDateString("fr-FR", { month: "short", year: "2-digit", timeZone: "UTC" });

  const revenueSeries = months.map((m) => {
    const monthEnd = new Date(`${m}-01T00:00:00Z`);
    monthEnd.setUTCMonth(monthEnd.getUTCMonth() + 1);
    const recurring = sum(
      subs
        .filter((s) => ["active", "retard"].includes(s.status))
        .filter((s) => s.started_at && new Date(s.started_at).getTime() < monthEnd.getTime()),
      monthlyOf
    );
    const setup = sum(
      subs.filter((s) => monthKey(s.started_at) === m),
      (s) => s.setup_fee_fcfa
    );
    return { mois: labelOf(m), abonnements: Math.round(recurring), mise_en_service: setup };
  });

  const academiesGrowth = months.map((m) => ({
    mois: labelOf(m),
    academies: academies.filter((a) => monthKey(a.created_date) && monthKey(a.created_date) <= m).length,
  }));

  const studentsGrowth = months.map((m) => ({
    mois: labelOf(m),
    etudiants: students.filter((s) => monthKey(s.created_date) && monthKey(s.created_date) <= m).length,
  }));

  const planSplitMap = {};
  academies.forEach((a) => {
    const key = a.subscription_plan || "Non défini";
    planSplitMap[key] = (planSplitMap[key] ?? 0) + 1;
  });
  const planSplit = Object.entries(planSplitMap).map(([name, value]) => ({ name, value }));

  const geoMap = {};
  academies.forEach((a) => {
    const key = a.country || "Non renseigné";
    geoMap[key] = (geoMap[key] ?? 0) + 1;
  });
  const geoSplit = Object.entries(geoMap).map(([name, value]) => ({ name, value }));

  const aiPerAcademy = Object.entries(aiByAcademy)
    .map(([academyId, count]) => {
      const academy = academies.find((a) => a.id === academyId);
      return {
        id: academyId,
        name: academy?.name ?? "Académie",
        requetes: count,
        quota: academy?.ai_monthly_quota ?? 0,
        pourcentage: academy?.ai_monthly_quota
          ? Math.round((count / academy.ai_monthly_quota) * 100)
          : null,
      };
    })
    .sort((a, b) => b.requetes - a.requetes);

  const expenseSeries = months.map((m) => ({
    mois: labelOf(m),
    depenses: sum(expenses.filter((e) => monthKey(e.date) === m), (e) => e.amount_fcfa),
  }));

  const churnBase = subs.filter((s) => s.status !== "brouillon");
  const churned = churnBase.filter((s) => s.status === "archivée").length;
  const churnRate = churnBase.length >= 3 && churned > 0 ? Math.round((churned / churnBase.length) * 100) : null;

  const revenuePerAcademy = academies
    .map((a) => {
      const sub = subs.find((s) => s.academy_id === a.id && ["active", "essai", "retard"].includes(s.status));
      const studentsCount = students.filter((s) => s.academy_id === a.id).length;
      const aiUsed = aiByAcademy[a.id] ?? 0;
      const cost = aiUsed * 0; // coût réel non accessible : laissé « Non renseigné »
      return {
        id: a.id,
        name: a.name,
        plan_name: sub?.plan_name ?? a.subscription_plan ?? "Non défini",
        status: a.status,
        students: studentsCount,
        ai_used: aiUsed,
        mrr: sub && sub.status === "active" ? Math.round(monthlyOf(sub)) : 0,
        estimated_cost: cost > 0 ? cost : null,
      };
    })
    .sort((a, b) => b.mrr - a.mrr);

  return {
    generated_at: now.toISOString(),
    range: { from: start.toISOString(), to: end.toISOString() },
    counts: {
      academies_total: academies.length,
      active: byStatus("active"),
      trial: byStatus("essai"),
      suspended: byStatus("suspendue"),
      late: byStatus("retard"),
      draft: byStatus("brouillon") + byStatus("configuration"),
      demo: byStatus("demo"),
      archived: byStatus("archivée"),
      students_total: students.length,
      coaches: members.filter((m) => ["ACADEMY_OWNER", "TRAINER"].includes(m.academy_role)).length,
      collaborators: members.filter((m) => m.academy_role !== "STUDENT").length,
      courses_total: courses.length,
      ai_requests: aiUsedTotal,
      ai_quota: aiQuotaTotal,
      ai_percent: aiQuotaTotal ? Math.round((aiUsedTotal / aiQuotaTotal) * 100) : null,
      new_academies: academies.filter((a) => inRange(a.created_date)).length,
      new_students: students.filter((s) => inRange(s.created_date)).length,
    },
    finance: {
      mrr: Math.round(mrr),
      arr: Math.round(arr),
      setup_revenue: setupRevenue,
      extra_revenue: null,
      billed: Math.round(mrr),
      collected: Math.round(mrr),
      unpaid_count: lateSubs.length,
      unpaid_amount: Math.round(sum(lateSubs, (s) => s.amount_fcfa)),
      costs_range: monthlyCosts,
      costs_total: costsAllTime,
      ai_costs: aiCosts,
      margin_month: monthlyCosts > 0 ? Math.round(mrr - monthlyCosts) : null,
      margin_rate: monthlyCosts > 0 && mrr > 0 ? Math.round(((mrr - monthlyCosts) / mrr) * 100) : null,
      has_costs: monthlyCosts > 0,
      has_revenue: mrr > 0,
    },
    expiring,
    revenueSeries,
    academiesGrowth,
    studentsGrowth,
    planSplit,
    geoSplit,
    aiPerAcademy,
    expenseSeries,
    churnRate,
    revenuePerAcademy,
    plans,
    academies,
    subscriptions: subs,
  };
}

// Résumé compact et vérifiable fourni à l'assistant de direction IA.
export function executiveBrief(metrics) {
  const c = metrics.counts;
  const f = metrics.finance;
  const lines = [
    `Académies : ${c.academies_total} au total — ${c.active} actives, ${c.trial} en essai, ${c.late} en retard de paiement, ${c.suspended} suspendues, ${c.draft} en brouillon/configuration, ${c.demo} en démonstration, ${c.archived} archivées.`,
    `Étudiants : ${c.students_total}. Coachs/responsables : ${c.coaches}. Collaborateurs : ${c.collaborators}. Formations : ${c.courses_total}.`,
    `MRR : ${f.mrr} FCFA. ARR : ${f.arr} FCFA. Revenus de mise en service : ${f.setup_revenue} FCFA. Impayés : ${f.unpaid_count} abonnement(s) en retard pour ${f.unpaid_amount} FCFA.`,
    `Coûts opérationnels renseignés sur la période : ${f.costs_range} FCFA (dont IA : ${f.ai_costs} FCFA). ${f.has_costs ? `Marge mensuelle estimée : ${f.margin_month} FCFA (${f.margin_rate} %).` : "Marge : non calculable, aucun coût opérationnel n'est renseigné."}`,
    `Consommation IA : ${c.ai_requests} requêtes sur la période pour un quota cumulé de ${c.ai_quota} (${c.ai_percent ?? "non renseigné"} %).`,
    `Échéances dans les 30 prochains jours : ${metrics.expiring.length ? metrics.expiring.map((e) => `${e.academy_name} (${e.plan_name}, ${String(e.date).slice(0, 10)})`).join(" ; ") : "aucune"}.`,
    `Consommation IA par académie : ${metrics.aiPerAcademy.length ? metrics.aiPerAcademy.map((a) => `${a.name} ${a.requetes}/${a.quota}`).join(" ; ") : "aucune donnée"}.`,
    `Revenus par académie : ${metrics.revenuePerAcademy.filter((r) => r.mrr > 0).map((r) => `${r.name} ${r.mrr} FCFA/mois`).join(" ; ") || "aucun abonnement actif facturé"}.`,
  ];
  return lines.join("\n");
}
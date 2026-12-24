// Assemble les données réelles de l'académie pour chaque collaborateur IA.
// Chaque agent reçoit un dossier compact et borné, limité à son domaine.
import { fcfa, shortDate } from "@/lib/format";

const page = (res) => (Array.isArray(res) ? res : res?.items ?? []);
const monthKey = (iso) => (iso ? String(iso).slice(0, 7) : "");
const sum = (list, fn) => list.reduce((s, item) => s + (Number(fn(item)) || 0), 0);
const MAX_TEXT = 7000;

// Toutes les lectures sont filtrées sur l'académie : un agent ne voit jamais
// les données d'une autre académie.
async function safeList(service, entity, academyId, ...args) {
  try {
    const [sort, limit] = args;
    return page(await service.entities[entity].filter({ academy_id: academyId }, { sort, limit }));
  } catch {
    return [];
  }
}

const groupCount = (list, keyFn) => {
  const map = {};
  list.forEach((x) => {
    const k = keyFn(x) || "Non précisé";
    map[k] = (map[k] ?? 0) + 1;
  });
  return Object.entries(map).sort((a, b) => b[1] - a[1]);
};

const groupSum = (list, keyFn, valFn) => {
  const map = {};
  list.forEach((x) => {
    const k = keyFn(x) || "Non précisé";
    map[k] = (map[k] ?? 0) + (Number(valFn(x)) || 0);
  });
  return Object.entries(map).sort((a, b) => b[1] - a[1]);
};

const countText = (entries, max = 6) =>
  entries
    .slice(0, max)
    .map(([k, v]) => `${k} (${v})`)
    .join(", ") || "aucune donnée";

const sumText = (entries, max = 6) =>
  entries
    .slice(0, max)
    .map(([k, v]) => `${k} : ${fcfa(v)}`)
    .join(" · ") || "aucune donnée";

// Données déclarées avant l'exécution (affichées sur la fiche de l'agent).
export const AGENT_SCOPES = {
  orchestrateur: ["Indicateurs clés", "Étudiants", "Formations", "Finances", "Événements", "Prospects", "Rendez-vous", "Dossiers récents"],
  direction: ["Indicateurs clés", "Étudiants", "Formations", "Finances", "Événements", "Prospects", "Rendez-vous", "Dossiers récents"],
  secretaire: ["Rendez-vous", "Événements à venir", "Prospects"],
  commercial: ["Prospects", "Factures", "Catalogue des formations", "Réservations"],
  community: ["Événements", "Catalogue des formations", "Bibliothèque", "Lives"],
  pedagogie: ["Formations et modules", "Inscriptions", "Étudiants"],
  finance: ["Factures", "Dépenses", "Paiements", "Réservations"],
  evenement: ["Événements", "Catégories de billets", "Réservations"],
  contenu: ["Bibliothèque", "Lives", "Formations"],
  analyse: ["Étudiants", "Inscriptions", "Certificats"],
  bibliotheque: ["Bibliothèque"],
};

async function loadData(service, academyId) {
  const [
    students,
    enrollments,
    courses,
    modules,
    events,
    tiers,
    reservations,
    invoices,
    expenses,
    payments,
    leads,
    appointments,
    media,
    live,
    certificates,
    tasks,
  ] = await Promise.all([
    safeList(service, "StudentProfile", academyId, "-created_date", 300),
    safeList(service, "Enrollment", academyId, "-updated_date", 300),
    safeList(service, "Course", academyId, "title", 100),
    safeList(service, "Module", academyId, "position", 400),
    safeList(service, "Event", academyId, "date", 30),
    safeList(service, "TicketTier", academyId, undefined, 200),
    safeList(service, "Reservation", academyId, "-created_date", 300),
    safeList(service, "Invoice", academyId, "-issued_date", 200),
    safeList(service, "Expense", academyId, "-date", 150),
    safeList(service, "Payment", academyId, "-date", 200),
    safeList(service, "Lead", academyId, "-created_date", 100),
    safeList(service, "Appointment", academyId, "date", 100),
    safeList(service, "MediaItem", academyId, "-created_date", 200),
    safeList(service, "LiveSession", academyId, "starts_at", 50),
    safeList(service, "Certificate", academyId, "-issued_date", 100),
    safeList(service, "AgentTask", academyId, "-created_date", 10),
  ]);
  return {
    students,
    enrollments,
    courses,
    modules,
    events,
    tiers,
    reservations,
    invoices,
    expenses,
    payments,
    leads,
    appointments,
    media,
    live,
    certificates,
    tasks,
  };
}

function studentSnapshot(d) {
  const s = d.students;
  const need = s.filter((x) => x.status === "à accompagner" || (x.streak ?? 0) === 0);
  const lines = [
    `- Profils étudiants : ${s.length} (${countText(groupCount(s, (x) => x.status), 8)})`,
    `- Objectifs principaux : ${countText(groupCount(s.filter((x) => x.main_goal), (x) => x.main_goal), 6)}`,
    `- Villes : ${countText(groupCount(s.filter((x) => x.city), (x) => x.city), 5)}`,
    `- Étudiants à accompagner (statut ou activité à zéro) : ${need.length}`,
  ];
  need.slice(0, 10).forEach((x) => {
    lines.push(
      `  • ${x.full_name} — ${x.city ?? "ville non renseignée"} — statut ${x.status ?? "non précisé"} — série ${x.streak ?? 0} j — objectif : ${x.main_goal ?? "non précisé"}`
    );
  });
  if (need.length > 10) lines.push(`  • (+ ${need.length - 10} autres)`);
  return { lines, label: `${s.length} étudiants` };
}

function enrollmentSnapshot(d) {
  const en = d.enrollments;
  const avg = en.length ? Math.round(sum(en, (e) => e.progress_percent) / en.length) : 0;
  const lines = [
    `- Inscriptions enregistrées : ${en.length} (${countText(groupCount(en, (e) => e.status), 5)})`,
    `- Progression moyenne : ${avg} %`,
  ];
  const perCourse = groupCount(en, (e) => e.course_title || "Formation sans titre");
  perCourse.slice(0, 12).forEach(([title, n]) => {
    const items = en.filter((e) => (e.course_title || "Formation sans titre") === title);
    const p = items.length ? Math.round(sum(items, (e) => e.progress_percent) / items.length) : 0;
    lines.push(`  • ${title} : ${n} inscrit(s), progression moyenne ${p} %`);
  });
  return { lines, label: `${en.length} inscriptions` };
}

function courseSnapshot(d) {
  const c = d.courses;
  const lines = [
    `- Formations au catalogue : ${c.length} (${countText(groupCount(c, (x) => x.category), 6)})`,
  ];
  c.slice(0, 20).forEach((x) => {
    const modules = d.modules.filter((m) => m.course_id === x.id).length;
    lines.push(
      `  • ${x.title} — ${x.category ?? "sans catégorie"} — niveau ${x.level ?? "non précisé"} — ${fcfa(x.price_fcfa)}${x.is_free ? " (gratuite)" : ""} — ${x.duration_hours ?? "?"} h — ${modules || x.modules_count || 0} module(s) — ${x.students_count ?? 0} élèves affichés — ${x.published === false ? "non publiée" : "publiée"}`
    );
  });
  if (c.length > 20) lines.push(`  • (+ ${c.length - 20} autres)`);
  return { lines, label: `${c.length} formations` };
}

function financeSnapshot(d) {
  const now = new Date();
  const thisMonth = monthKey(now.toISOString());
  const inv = d.invoices;
  const paid = inv.filter((i) => i.status === "payée");
  const waiting = inv.filter((i) => i.status === "en attente");
  const late = inv.filter((i) => i.status === "en retard");
  const revenueMonth = sum(paid.filter((i) => monthKey(i.issued_date) === thisMonth), (i) => i.amount_fcfa);
  const expensesMonth = sum(d.expenses.filter((e) => monthKey(e.date) === thisMonth), (e) => e.amount_fcfa);
  const lines = [
    `- Factures : ${inv.length} — payées ${paid.length} (${fcfa(sum(paid, (i) => i.amount_fcfa))}) · en attente ${waiting.length} (${fcfa(sum(waiting, (i) => i.amount_fcfa))}) · en retard ${late.length} (${fcfa(sum(late, (i) => i.amount_fcfa))})`,
    `- Mois en cours (${thisMonth}) : facturé encaissé ${fcfa(revenueMonth)} · dépenses ${fcfa(expensesMonth)} · solde ${fcfa(revenueMonth - expensesMonth)}`,
    `- Dépenses par catégorie : ${sumText(groupSum(d.expenses, (e) => e.category, (e) => e.amount_fcfa), 6)}`,
    `- Paiements enregistrés : ${d.payments.length} (${sumText(groupSum(d.payments, (p) => p.kind, (p) => p.amount_fcfa), 4)})`,
  ];
  const unpaid = [...late, ...waiting].slice(0, 12);
  if (unpaid.length) {
    lines.push("- Factures à relancer :");
    unpaid.forEach((i) => {
      lines.push(
        `  • ${i.client_name} — ${i.label ?? "prestation"} — ${fcfa(i.amount_fcfa)} — ${i.status} — échéance ${shortDate(i.due_date)}`
      );
    });
  }
  return { lines, label: `${inv.length} factures` };
}

function eventSnapshot(d) {
  const today = new Date().toISOString().slice(0, 10);
  const lines = [`- Événements enregistrés : ${d.events.length}`];
  d.events.forEach((e) => {
    const remaining = Math.max(0, (e.capacity ?? 0) - (e.seats_taken ?? 0));
    const upcoming = String(e.date ?? "").slice(0, 10) >= today;
    lines.push(
      `  • ${e.title} — ${e.type ?? "événement"} — ${shortDate(e.date)} ${e.time ?? ""} — ${e.location ?? e.city ?? "lieu non précisé"} — ${e.seats_taken ?? 0}/${e.capacity ?? 0} places prises (${remaining} restantes) — statut ${e.status ?? "?"}${upcoming ? " — À VENIR" : ""}`
    );
  });
  return { lines, label: `${d.events.length} événements` };
}

function ticketSnapshot(d) {
  const lines = [];
  d.events.forEach((e) => {
    const tiers = d.tiers.filter((t) => t.event_id === e.id);
    if (!tiers.length) return;
    lines.push(`- ${e.title} :`);
    tiers.forEach((t) => {
      const remaining = Math.max(0, (t.quantity ?? 0) - (t.sold ?? 0));
      lines.push(
        `  • ${t.name} — ${fcfa(t.price_fcfa)} — ${t.sold ?? 0}/${t.quantity ?? 0} vendus (${remaining} restantes)`
      );
    });
  });
  if (!lines.length) lines.push("- Aucune catégorie de billet enregistrée.");
  return { lines, label: `${d.tiers.length} catégories de billets` };
}

function reservationSnapshot(d) {
  const res = d.reservations.filter((r) => r.status !== "annulée");
  const lines = [
    `- Réservations actives : ${res.length} (${countText(groupCount(d.reservations, (r) => r.status), 5)})`,
    `- Places réservées : ${sum(res, (r) => r.quantity ?? 1)} · Montant total : ${fcfa(sum(res, (r) => r.amount_fcfa))}`,
  ];
  groupSum(res, (r) => r.event_title || "Événement inconnu", (r) => r.amount_fcfa).forEach(([title, amount]) => {
    const items = res.filter((r) => (r.event_title || "Événement inconnu") === title);
    lines.push(
      `  • ${title} : ${items.length} réservation(s), ${sum(items, (r) => r.quantity ?? 1)} place(s), ${fcfa(amount)}`
    );
  });
  const recent = [...d.reservations]
    .sort((a, b) => String(b.created_date ?? "").localeCompare(String(a.created_date ?? "")))
    .slice(0, 8);
  if (recent.length) {
    lines.push("- Dernières réservations :");
    recent.forEach((r) => {
      lines.push(
        `  • ${r.participant_name} — ${r.event_title ?? "événement"} — ${r.tier_name ?? "catégorie"} × ${r.quantity ?? 1} — ${fcfa(r.amount_fcfa)} — ${r.status ?? "?"} — ${shortDate(r.created_date)}`
      );
    });
  }
  return { lines, label: `${d.reservations.length} réservations` };
}

function leadSnapshot(d) {
  const l = d.leads;
  const lines = [
    `- Prospects : ${l.length} (${countText(groupCount(l, (x) => x.status), 5)})`,
    `- Valeur potentielle : ${fcfa(sum(l.filter((x) => !["converti", "perdu"].includes(x.status)), (x) => x.value_fcfa))}`,
  ];
  l.filter((x) => !["converti", "perdu"].includes(x.status))
    .slice(0, 12)
    .forEach((x) => {
      lines.push(
        `  • ${x.name} — ${x.interest ?? "besoin non précisé"} — statut ${x.status ?? "?"} — source ${x.source ?? "non précisée"} — ${fcfa(x.value_fcfa)} — ${x.email ?? "sans e-mail"}`
      );
    });
  return { lines, label: `${l.length} prospects` };
}

function appointmentSnapshot(d) {
  const a = d.appointments;
  const lines = [
    `- Rendez-vous : ${a.length} (${countText(groupCount(a, (x) => x.status), 5)})`,
  ];
  [...a]
    .sort((x, y) => String(x.date ?? "").localeCompare(String(y.date ?? "")))
    .slice(0, 15)
    .forEach((x) => {
      lines.push(
        `  • ${shortDate(x.date)} ${x.time ?? ""} — ${x.requester_name} — ${x.type ?? "rendez-vous"} — statut ${x.status ?? "?"} — ${x.requester_email ?? "sans e-mail"}`
      );
    });
  return { lines, label: `${a.length} rendez-vous` };
}

function mediaSnapshot(d, full = false) {
  const m = d.media;
  const lines = [
    `- Bibliothèque : ${m.length} ressources (${countText(groupCount(m, (x) => x.type), 8)})`,
    `- Thèmes : ${countText(groupCount(m.filter((x) => x.theme), (x) => x.theme), 8)}`,
  ];
  m.slice(0, full ? 25 : 12).forEach((x) => {
    lines.push(
      `  • [${x.type_label ?? x.type}] ${x.title} — ${x.author ?? "auteur non précisé"} — thème ${x.theme ?? "non précisé"} — ${x.duration_min ?? "?"} min — ${x.is_free ? "gratuit" : "réservé aux membres"}${x.summary ? ` — ${String(x.summary).slice(0, 110)}` : ""}`
    );
  });
  if (m.length > (full ? 25 : 12)) lines.push(`  • (+ ${m.length - (full ? 25 : 12)} autres)`);
  return { lines, label: `${m.length} ressources` };
}

function liveSnapshot(d) {
  const l = d.live;
  const lines = [`- Lives et replays : ${l.length} (${countText(groupCount(l, (x) => x.status), 5)})`];
  l.slice(0, 10).forEach((x) => {
    lines.push(
      `  • ${x.title} — ${x.host ?? "animateur non précisé"} — statut ${x.status ?? "?"} — ${shortDate(x.starts_at)} — ${x.participants ?? 0} participants${x.description ? ` — ${String(x.description).slice(0, 100)}` : ""}`
    );
  });
  return { lines, label: `${l.length} lives et replays` };
}

function certificateSnapshot(d) {
  return {
    lines: [`- Certificats délivrés : ${d.certificates.length}`],
    label: `${d.certificates.length} certificats`,
  };
}

function taskSnapshot(d) {
  const t = d.tasks;
  const lines = [`- Derniers dossiers préparés : ${t.length}`];
  t.slice(0, 8).forEach((x) => {
    lines.push(`  • ${x.agent_name ?? x.agent_key} — ${x.title} — ${x.status ?? "?"} — ${shortDate(x.created_date)}`);
  });
  return { lines, label: `${t.length} dossiers récents` };
}

function buildGlobalSections(d) {
  return [
    ["Vue d'ensemble des étudiants", studentSnapshot(d)],
    ["Inscriptions et progression", enrollmentSnapshot(d)],
    ["Formations", courseSnapshot(d)],
    ["Finances", financeSnapshot(d)],
    ["Événements et billetterie", eventSnapshot(d)],
    ["Réservations", reservationSnapshot(d)],
    ["Prospects", leadSnapshot(d)],
    ["Rendez-vous", appointmentSnapshot(d)],
    ["Dossiers récents des agents", taskSnapshot(d)],
  ];
}

const SECTION_BUILDERS = {
  orchestrateur: buildGlobalSections,
  direction: buildGlobalSections,
  secretaire: (d) => [
    ["Rendez-vous", appointmentSnapshot(d)],
    ["Événements", eventSnapshot(d)],
    ["Prospects", leadSnapshot(d)],
  ],
  commercial: (d) => [
    ["Prospects", leadSnapshot(d)],
    ["Factures", financeSnapshot(d)],
    ["Catalogue des formations", courseSnapshot(d)],
    ["Réservations", reservationSnapshot(d)],
  ],
  community: (d) => [
    ["Événements", eventSnapshot(d)],
    ["Catalogue des formations", courseSnapshot(d)],
    ["Bibliothèque", mediaSnapshot(d)],
    ["Lives et replays", liveSnapshot(d)],
  ],
  pedagogie: (d) => [
    ["Formations et modules", courseSnapshot(d)],
    ["Inscriptions et progression", enrollmentSnapshot(d)],
    ["Étudiants", studentSnapshot(d)],
  ],
  finance: (d) => [
    ["Finances", financeSnapshot(d)],
    ["Réservations", reservationSnapshot(d)],
  ],
  evenement: (d) => [
    ["Événements", eventSnapshot(d)],
    ["Catégories de billets", ticketSnapshot(d)],
    ["Réservations", reservationSnapshot(d)],
  ],
  contenu: (d) => [
    ["Bibliothèque", mediaSnapshot(d)],
    ["Lives et replays", liveSnapshot(d)],
    ["Formations", courseSnapshot(d)],
  ],
  analyse: (d) => [
    ["Étudiants", studentSnapshot(d)],
    ["Inscriptions et progression", enrollmentSnapshot(d)],
    ["Certificats", certificateSnapshot(d)],
  ],
  bibliotheque: (d) => [["Bibliothèque", mediaSnapshot(d, true)]],
};

export async function buildAgentData(service, agentKey, academyId) {
  const key = String(agentKey || "").toLowerCase();
  const d = await loadData(service, academyId);
  const builder = SECTION_BUILDERS[key] ?? buildGlobalSections;
  const sections = builder(d);

  const sources = [];
  const blocks = sections.map(([title, part]) => {
    if (part.label && !sources.includes(part.label)) sources.push(part.label);
    return `## ${title}\n${part.lines.join("\n")}`;
  });

  const header = `Données réelles de l'académie extraites le ${shortDate(new Date().toISOString())} (base de l'application, montants en FCFA) :`;
  let text = `${header}\n\n${blocks.join("\n\n")}`;
  if (text.length > MAX_TEXT) text = `${text.slice(0, MAX_TEXT)}\n… (liste tronquée)`;

  return { text, sources };
}
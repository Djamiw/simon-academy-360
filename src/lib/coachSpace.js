import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { getUsage, releaseQuota, reserveQuota } from "@/lib/aiQuota.server";
import { AGENT_SCOPES, buildAgentData } from "@/lib/agentData.server";
import { checkInCore } from "@/lib/ticketing.server";
import { getDefaultAcademy, requireAcademyMember } from "@/lib/tenant.server";

const page = (res) => (Array.isArray(res) ? res : res?.items ?? []);
const monthKey = (iso) => (iso ? String(iso).slice(0, 7) : "");
const scoped = (academyId, query = {}) => ({ ...query, academy_id: academyId });

// Contexte coach : académie résolue côté serveur + appartenance vérifiée.
async function coachContext(context, options) {
  const service = context.getBase44().asServiceRole;
  const academy = await getDefaultAcademy(service);
  const access = await requireAcademyMember(service, context.user, academy, options);
  return { service, academy, ...access };
}

export const getCoachDashboard = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { service, academy, permissions } = await coachContext(context, { permission: "students.read" });
    const id = academy.id;

    const [students, enrollments, invoices, expenses, leads, appointments, reservations, events, courses, tasks, agents, directionUsage] =
      await Promise.all([
        service.entities.StudentProfile.filter(scoped(id), { sort: "-created_date", limit: 500 }),
        service.entities.Enrollment.filter(scoped(id), { sort: "-updated_date", limit: 500 }),
        service.entities.Invoice.filter(scoped(id), { sort: "-issued_date", limit: 300 }),
        service.entities.Expense.filter(scoped(id), { sort: "-date", limit: 200 }),
        service.entities.Lead.filter(scoped(id), { sort: "-created_date", limit: 200 }),
        service.entities.Appointment.filter(scoped(id), { sort: "-date", limit: 100 }),
        service.entities.Reservation.filter(scoped(id), { sort: "-created_date", limit: 300 }),
        service.entities.Event.filter(scoped(id), { sort: "date", limit: 20 }),
        service.entities.Course.filter(scoped(id, { published: true }), { limit: 60 }),
        service.entities.AgentTask.filter(scoped(id), { sort: "-created_date", limit: 30 }),
        service.entities.AIAgent.filter(scoped(id), { sort: "order", limit: 30 }),
        getUsage(service, { email: context.user.email, feature: "direction", academyId: id }),
      ]);

    const studentList = page(students);
    const enrollList = page(enrollments);
    const invoiceList = page(invoices);
    const expenseList = page(expenses);
    const reservationList = page(reservations);
    const courseList = page(courses);

    const now = new Date();
    const thisMonth = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;

    const paidInvoices = invoiceList.filter((i) => i.status === "payée");
    const revenueMonth = paidInvoices
      .filter((i) => monthKey(i.issued_date) === thisMonth)
      .reduce((s, i) => s + (i.amount_fcfa ?? 0), 0);
    const pending = invoiceList
      .filter((i) => i.status !== "payée")
      .reduce((s, i) => s + (i.amount_fcfa ?? 0), 0);
    const expensesMonth = expenseList
      .filter((e) => monthKey(e.date) === thisMonth)
      .reduce((s, e) => s + (e.amount_fcfa ?? 0), 0);

    const months = [];
    for (let i = 7; i >= 0; i -= 1) {
      const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
      months.push(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`);
    }
    const revenueSeries = months.map((m) => ({
      mois: new Date(`${m}-01T00:00:00Z`).toLocaleDateString("fr-FR", {
        month: "short",
        timeZone: "UTC",
      }),
      revenus: paidInvoices.filter((i) => monthKey(i.issued_date) === m).reduce((s, i) => s + (i.amount_fcfa ?? 0), 0),
      inscriptions: studentList.filter((s) => monthKey(s.created_date) === m).length,
    }));

    const topCourses = courseList
      .map((c) => {
        const items = enrollList.filter((e) => e.course_id === c.id);
        const avg = items.length
          ? Math.round(items.reduce((s, e) => s + (e.progress_percent ?? 0), 0) / items.length)
          : 0;
        return {
          title: c.title,
          étudiants: items.length || Math.round((c.students_count ?? 0) / 40),
          complétion: avg,
          revenus: (items.length || Math.round((c.students_count ?? 0) / 40)) * (c.price_fcfa ?? 0),
        };
      })
      .sort((a, c) => c.étudiants - a.étudiants)
      .slice(0, 5);

    const domainMap = {};
    studentList.forEach((s) => {
      const key = s.main_goal || s.interests?.[0] || "Non précisé";
      domainMap[key] = (domainMap[key] ?? 0) + 1;
    });
    const domainSplit = Object.entries(domainMap)
      .map(([name, value]) => ({ name, value }))
      .sort((a, c) => c.value - a.value)
      .slice(0, 6);

    const needingHelp = studentList
      .filter((s) => s.status === "à accompagner" || (s.streak ?? 0) === 0)
      .slice(0, 6)
      .map((s) => {
        const enr = enrollList.find((e) => e.user_email === s.user_email);
        return {
          id: s.id,
          name: s.full_name,
          city: s.city,
          course: enr?.course_title ?? "Aucune formation",
          progress: enr?.progress_percent ?? 0,
          streak: s.streak ?? 0,
        };
      });

    const nextEvent = page(events).find((e) => new Date(e.date) >= new Date()) ?? null;

    return {
      academyName: academy.name,
      can: {
        finance: permissions.includes("*") || permissions.includes("finance.read"),
        agents: permissions.includes("*") || permissions.includes("agents.run"),
        checkin: permissions.includes("*") || permissions.includes("checkin"),
      },
      stats: {
        students_total: studentList.length,
        students_active: studentList.filter((s) => s.status === "actif").length,
        new_signups: studentList.filter((s) => monthKey(s.created_date) === thisMonth).length,
        revenue_month: revenueMonth,
        pending_payments: pending,
        expenses_month: expensesMonth,
        event_participants: reservationList
          .filter((r) => r.status !== "annulée")
          .reduce((s, r) => s + (r.quantity ?? 1), 0),
        students_needing_help: studentList.filter((s) => s.status === "à accompagner").length,
        appointment_requests: page(appointments).filter((a) => a.status === "demandé").length,
        completion_rate: enrollList.length
          ? Math.round(enrollList.reduce((s, e) => s + (e.progress_percent ?? 0), 0) / enrollList.length)
          : 0,
      },
      revenueSeries,
      topCourses,
      domainSplit,
      needingHelp,
      appointments: page(appointments).slice(0, 6),
      leads: page(leads).slice(0, 8),
      reservations: reservationList.slice(0, 8),
      tasks: page(tasks).slice(0, 6),
      agents: page(agents),
      nextEvent,
      expenses: expenseList.slice(0, 8),
      invoices: invoiceList.slice(0, 10),
      aiUsage: { direction: directionUsage },
    };
  });

export const checkInReservation = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      code: z.string().min(4).max(60),
      eventId: z.string().max(80).optional(),
    })
  )
  .handler(async ({ data, context }) => {
    const { service, academy } = await coachContext(context, { permission: "checkin" });
    return checkInCore(service, { ...data, academyId: academy.id });
  });

export const getCheckInOverview = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { service, academy } = await coachContext(context, { permission: "checkin" });
    const id = academy.id;
    const [events, reservations] = await Promise.all([
      service.entities.Event.filter(scoped(id), { sort: "date", limit: 20 }),
      service.entities.Reservation.filter(scoped(id), { sort: "-created_date", limit: 500 }),
    ]);
    const eventList = page(events);
    const resList = page(reservations).filter((r) => r.status !== "annulée");
    const todayPrefix = new Date().toISOString().slice(0, 10);
    const validated = resList.filter((r) => r.checked_in_at);
    const entriesToday = resList
      .filter((r) => String(r.checked_in_at ?? "").startsWith(todayPrefix))
      .reduce((s, r) => s + Math.max(1, r.entries_used ?? (r.checked_in ? r.quantity ?? 1 : 0)), 0);
    const recent = validated
      .sort((a, c) => String(c.checked_in_at).localeCompare(String(a.checked_in_at)))
      .slice(0, 8)
      .map((r) => ({
        id: r.id,
        participant_name: r.participant_name,
        event_title: r.event_title,
        tier_name: r.tier_name,
        entries_used: r.entries_used ?? 1,
        quantity: r.quantity ?? 1,
        checked_in_at: r.checked_in_at,
      }));
    return {
      events: eventList.map((e) => ({ id: e.id, title: e.title, date: e.date, status: e.status })),
      stats: {
        entries_total: resList.reduce(
          (s, r) => s + (r.entries_used ?? (r.checked_in ? r.quantity ?? 1 : 0)),
          0
        ),
        entries_today: entriesToday,
        tickets_used: validated.length,
        tickets_sold: resList.reduce((s, r) => s + (r.quantity ?? 1), 0),
      },
      recent,
    };
  });

export const runAgentTask = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      agentKey: z.string().min(1).max(40),
      request: z.string().min(4).max(1200),
    })
  )
  .handler(async ({ data, context }) => {
    const { service, academy } = await coachContext(context, {
      permission: "agents.run",
      module: "agents",
    });
    const id = academy.id;
    const agents = page(
      await service.entities.AIAgent.filter(scoped(id, { key: data.agentKey }), { limit: 1 })
    );
    const agent = agents[0];
    if (!agent) throw new Error("Agent introuvable");

    const quota = await reserveQuota(service, { email: context.user.email, feature: "agent", academyId: id });
    if (!quota.allowed) {
      return { quotaExceeded: true, message: quota.message, usage: { used: quota.used, limit: quota.limit } };
    }

    try {
      const dossier = await buildAgentData(service, agent.key, id);
      const deliverable = await service.integrations.Core.InvokeLLM({
        prompt: `Tu es « ${agent.name} », un agent IA de ${academy.name}${academy.city ? ` (académie de formation à ${academy.city}${academy.country ? `, ${academy.country}` : ""})` : ""}. Mission : ${agent.mission}${agent.capabilities?.length ? `\nTes savoir-faire : ${agent.capabilities.join(", ")}.` : ""}

${dossier.text}

Le coach te confie cette demande : « ${data.request} »

Consignes :
- Appuie chaque constat et chaque recommandation sur les données réelles ci-dessus : reprends les chiffres, noms, dates et montants exacts.
- N'invente aucun chiffre absent des données ; si une information manque, signale-le clairement.
- Produis un livrable professionnel, prêt à être validé par le coach, en français, structuré avec des titres courts et des listes. Utilise des montants en ${academy.currency ?? "FCFA"} réalistes.
- Ne prétends jamais avoir envoyé un email, publié quoi que ce soit ou effectué un paiement : tu prépares uniquement une proposition soumise à validation humaine.
- Termine par une section « Points à valider » de 3 puces.`,
      });

      const task = await service.entities.AgentTask.create({
        academy_id: id,
        agent_key: agent.key,
        agent_name: agent.name,
        title: data.request.slice(0, 90),
        request: data.request,
        deliverable: typeof deliverable === "string" ? deliverable : "",
        status: "à valider",
        data_used: dossier.sources,
      });

      return { task, usage: { used: quota.used, limit: quota.limit } };
    } catch (error) {
      await releaseQuota(service, quota.logId);
      throw error;
    }
  });

export const updateAgentTask = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().min(1).max(80),
      status: z.enum(["brouillon", "à valider", "approuvé", "refusé"]),
    })
  )
  .handler(async ({ data, context }) => {
    const { service, academy } = await coachContext(context, { permission: "agents.run" });
    const task = await service.entities.AgentTask.get(data.id).catch(() => null);
    if (!task || task.academy_id !== academy.id) throw new Error("Dossier introuvable");
    await service.entities.AgentTask.update(data.id, { status: data.status });
    return { ok: true };
  });

export const getAgentWorkspace = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { service, academy } = await coachContext(context, { permission: "agents.run" });
    const id = academy.id;
    const [agents, tasks, agentUsage] = await Promise.all([
      service.entities.AIAgent.filter(scoped(id), { sort: "order", limit: 30 }),
      service.entities.AgentTask.filter(scoped(id), { sort: "-created_date", limit: 40 }),
      getUsage(service, { email: context.user.email, feature: "agent", academyId: id }),
    ]);
    return { agents: page(agents), tasks: page(tasks), usage: agentUsage, scopes: AGENT_SCOPES };
  });
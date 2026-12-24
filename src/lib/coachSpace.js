import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { getUsage, releaseQuota, reserveQuota } from "@/lib/aiQuota.server";
import { AGENT_SCOPES, buildAgentData } from "@/lib/agentData.server";
import { checkInCore } from "@/lib/ticketing.server";

const page = (res) => (Array.isArray(res) ? res : res?.items ?? []);
const monthKey = (iso) => (iso ? String(iso).slice(0, 7) : "");

export const getCoachDashboard = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    if (context.user.role !== "admin") throw new Error("Accès réservé au coach");
    const b = context.getBase44();

    const [students, enrollments, invoices, expenses, leads, appointments, reservations, events, courses, tasks, agents, directionUsage] =
      await Promise.all([
        b.entities.StudentProfile.list("-created_date", 500),
        b.entities.Enrollment.list("-updated_date", 500),
        b.entities.Invoice.list("-issued_date", 300),
        b.entities.Expense.list("-date", 200),
        b.entities.Lead.list("-created_date", 200),
        b.entities.Appointment.list("-date", 100),
        b.entities.Reservation.list("-created_date", 300),
        b.entities.Event.list("date", 20),
        b.entities.Course.filter({ published: true }, { limit: 60 }),
        b.entities.AgentTask.list("-created_date", 30),
        b.entities.AIAgent.list("order", 30),
        getUsage(b.asServiceRole, { email: context.user.email, feature: "direction" }),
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
    if (context.user.role !== "admin") throw new Error("Accès réservé au coach");
    return checkInCore(context.getBase44().asServiceRole, data);
  });

export const getCheckInOverview = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    if (context.user.role !== "admin") throw new Error("Accès réservé au coach");
    const b = context.getBase44();
    const [events, reservations] = await Promise.all([
      b.entities.Event.list("date", 20),
      b.entities.Reservation.list("-created_date", 500),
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
    if (context.user.role !== "admin") throw new Error("Accès réservé au coach");
    const b = context.getBase44();
    const service = b.asServiceRole;
    const agents = page(await b.entities.AIAgent.filter({ key: data.agentKey }, { limit: 1 }));
    const agent = agents[0];
    if (!agent) throw new Error("Agent introuvable");

    const quota = await reserveQuota(service, { email: context.user.email, feature: "agent" });
    if (!quota.allowed) {
      return { quotaExceeded: true, message: quota.message, usage: { used: quota.used, limit: quota.limit } };
    }

    try {
      const context = await buildAgentData(service, agent.key);
      const deliverable = await service.integrations.Core.InvokeLLM({
        prompt: `Tu es « ${agent.name} », un agent IA de Simon Academy 360° (académie de formation à Ouagadougou, Burkina Faso). Mission : ${agent.mission}${agent.capabilities?.length ? `\nTes savoir-faire : ${agent.capabilities.join(", ")}.` : ""}

${context.text}

Le coach te confie cette demande : « ${data.request} »

Consignes :
- Appuie chaque constat et chaque recommandation sur les données réelles ci-dessus : reprends les chiffres, noms, dates et montants exacts.
- N'invente aucun chiffre absent des données ; si une information manque, signale-le clairement.
- Produis un livrable professionnel, prêt à être validé par le coach, en français, structuré avec des titres courts et des listes. Utilise des montants en FCFA réalistes pour le Burkina Faso.
- Ne prétends jamais avoir envoyé un email, publié quoi que ce soit ou effectué un paiement : tu prépares uniquement une proposition soumise à validation humaine.
- Termine par une section « Points à valider » de 3 puces.`,
      });

      const task = await b.entities.AgentTask.create({
        agent_key: agent.key,
        agent_name: agent.name,
        title: data.request.slice(0, 90),
        request: data.request,
        deliverable: typeof deliverable === "string" ? deliverable : "",
        status: "à valider",
        data_used: context.sources,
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
    if (context.user.role !== "admin") throw new Error("Accès réservé au coach");
    await context.getBase44().entities.AgentTask.update(data.id, { status: data.status });
    return { ok: true };
  });

export const getAgentWorkspace = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    if (context.user.role !== "admin") throw new Error("Accès réservé au coach");
    const b = context.getBase44();
    const [agents, tasks, agentUsage] = await Promise.all([
      b.entities.AIAgent.list("order", 30),
      b.entities.AgentTask.list("-created_date", 40),
      getUsage(b.asServiceRole, { email: context.user.email, feature: "agent" }),
    ]);
    return { agents: page(agents), tasks: page(tasks), usage: agentUsage, scopes: AGENT_SCOPES };
  });
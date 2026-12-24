// Fonctions serveur complémentaires de l'espace super administrateur (MentorIA).
// Chaque fonction vérifie l'accès propriétaire côté serveur (requirePlatformOwner).
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { MODULE_CATALOG, requirePlatformOwner } from "@/lib/tenant.server";
import { buildPlatformMetrics, getSettings, logActivity } from "@/lib/platform.server";

const page = (res) => (Array.isArray(res) ? res : res?.items ?? []);
const sum = (arr, pick) => arr.reduce((s, x) => s + (Number(pick(x)) || 0), 0);
const monthPrefix = () => {
  const now = new Date();
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
};

const rangeInput = z
  .object({ from: z.string().optional(), to: z.string().optional() })
  .optional();

// ── Analyses et statistiques ─────────────────────────────────────────────
export const getAnalyticsAdmin = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ range: rangeInput }))
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    await requirePlatformOwner(service, context.user);
    const m = await buildPlatformMetrics(service, data.range ?? {});
    return {
      generated_at: m.generated_at,
      range: m.range,
      counts: m.counts,
      finance: m.finance,
      revenueSeries: m.revenueSeries,
      academiesGrowth: m.academiesGrowth,
      studentsGrowth: m.studentsGrowth,
      planSplit: m.planSplit,
      geoSplit: m.geoSplit,
      aiPerAcademy: m.aiPerAcademy,
      expenseSeries: m.expenseSeries,
      churnRate: m.churnRate,
      expiring: m.expiring,
    };
  });

// ── Mes clients ──────────────────────────────────────────────────────────
export const getClientsAdmin = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const service = context.getBase44().asServiceRole;
    await requirePlatformOwner(service, context.user);
    const m = await buildPlatformMetrics(service, {});
    const byId = new Map(m.revenuePerAcademy.map((r) => [r.id, r]));
    const clients = m.academies.map((a) => {
      const r = byId.get(a.id) ?? {};
      return {
        id: a.id,
        name: a.name,
        slug: a.slug,
        status: a.status,
        owner_name: a.owner_name || a.coach_name || "",
        owner_email: a.owner_email || "",
        contact_email: a.contact_email || "",
        contact_phone: a.contact_phone || "",
        country: a.country || "",
        city: a.city || "",
        created_date: a.created_date,
        plan_name: r.plan_name || a.subscription_plan || "Non défini",
        students: r.students ?? 0,
        mrr: r.mrr ?? 0,
        next_renewal_date: a.next_renewal_date || a.trial_end_date || "",
      };
    });
    return { clients };
  });

// ── Collaborateurs de la plateforme ─────────────────────────────────────
export const getCollaboratorsAdmin = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const service = context.getBase44().asServiceRole;
    await requirePlatformOwner(service, context.user);
    const [membersRes, academiesRes] = await Promise.all([
      service.entities.AcademyMembership.list({ limit: 1000 }),
      service.entities.Academy.list({ limit: 300 }),
    ]);
    const academies = page(academiesRes);
    const rows = page(membersRes).map((m) => {
      const a = academies.find((x) => x.id === m.academy_id);
      return {
        id: m.id,
        academy_id: m.academy_id,
        academy_name: a?.name ?? "Académie",
        user_email: m.user_email || "",
        academy_role: m.academy_role,
        status: m.status || "actif",
        joined_at: m.joined_at || m.created_date,
      };
    });
    return {
      rows,
      academies: academies.map((a) => ({ id: a.id, name: a.name })),
    };
  });

// ── Facturation (abonnements facturés aux académies) ────────────────────
export const getBillingAdmin = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const service = context.getBase44().asServiceRole;
    await requirePlatformOwner(service, context.user);
    const m = await buildPlatformMetrics(service, {});
    const academyName = (id) => m.academies.find((a) => a.id === id)?.name ?? "Académie";
    const rows = m.subscriptions
      .map((s) => ({
        id: s.id,
        academy_id: s.academy_id,
        academy_name: academyName(s.academy_id),
        plan_name: s.plan_name,
        billing_cycle: s.billing_cycle,
        amount_fcfa: s.amount_fcfa ?? 0,
        discount_percent: s.discount_percent ?? 0,
        setup_fee_fcfa: s.setup_fee_fcfa ?? 0,
        status: s.status,
        started_at: s.started_at,
        renewal_date: s.renewal_date || s.trial_end_date || "",
      }))
      .sort((a, b) => String(b.started_at ?? "").localeCompare(String(a.started_at ?? "")));
    return { rows, finance: m.finance, expiring: m.expiring };
  });

// ── Dépenses de la plateforme ───────────────────────────────────────────
export const getExpensesAdmin = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const service = context.getBase44().asServiceRole;
    await requirePlatformOwner(service, context.user);
    const [expensesRes, m] = await Promise.all([
      service.entities.PlatformExpense.list({ sort: "-date", limit: 300 }),
      buildPlatformMetrics(service, {}),
    ]);
    const expenses = page(expensesRes);
    const byCategory = {};
    expenses.forEach((e) => {
      byCategory[e.category] = (byCategory[e.category] ?? 0) + (Number(e.amount_fcfa) || 0);
    });
    return {
      expenses,
      series: m.expenseSeries,
      byCategory: Object.entries(byCategory).map(([name, value]) => ({ name, value })),
      total: sum(expenses, (e) => e.amount_fcfa),
    };
  });

// ── Rentabilité par client ──────────────────────────────────────────────
export const getProfitabilityAdmin = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const service = context.getBase44().asServiceRole;
    await requirePlatformOwner(service, context.user);
    const m = await buildPlatformMetrics(service, {});
    const byPlan = {};
    m.revenuePerAcademy.forEach((r) => {
      if (!byPlan[r.plan_name]) byPlan[r.plan_name] = { plan: r.plan_name, clients: 0, mrr: 0, students: 0 };
      byPlan[r.plan_name].clients += 1;
      byPlan[r.plan_name].mrr += r.mrr;
      byPlan[r.plan_name].students += r.students;
    });
    return {
      rows: m.revenuePerAcademy,
      finance: m.finance,
      byPlan: Object.values(byPlan).sort((a, b) => b.mrr - a.mrr),
    };
  });

// ── Gestion des agents IA ───────────────────────────────────────────────
export const getAgentsAdmin = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const service = context.getBase44().asServiceRole;
    await requirePlatformOwner(service, context.user);
    const [agentsRes, academiesRes] = await Promise.all([
      service.entities.AIAgent.list({ sort: "order", limit: 300 }),
      service.entities.Academy.list({ limit: 300 }),
    ]);
    const academies = page(academiesRes);
    const agents = page(agentsRes).map((a) => ({
      id: a.id,
      academy_id: a.academy_id,
      academy_name: academies.find((x) => x.id === a.academy_id)?.name ?? "Académie",
      key: a.key,
      name: a.name,
      mission: a.mission,
      status: a.status || "actif",
    }));
    return {
      agents,
      academies: academies.map((a) => ({ id: a.id, name: a.name, enabled_agents: a.enabled_agents ?? [] })),
    };
  });

export const setAgentStatus = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(80), status: z.enum(["actif", "en veille"]) }))
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    await requirePlatformOwner(service, context.user);
    const agent = await service.entities.AIAgent.get(data.id).catch(() => null);
    if (!agent) throw Object.assign(new Error("Agent introuvable"), { status: 404 });
    await service.entities.AIAgent.update(data.id, { status: data.status });
    const academy = await service.entities.Academy.get(agent.academy_id).catch(() => null);
    await logActivity(service, context.user, {
      action: `Agent IA « ${agent.name} » ${data.status === "actif" ? "activé" : "mis en veille"}`,
      target_type: "module",
      academy,
      details: `Agent ${agent.key}`,
    });
    return { ok: true };
  });

// ── Modules et fonctionnalités ──────────────────────────────────────────
export const getModulesAdmin = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const service = context.getBase44().asServiceRole;
    await requirePlatformOwner(service, context.user);
    const academies = page(await service.entities.Academy.list({ limit: 300 }));
    return {
      catalog: MODULE_CATALOG,
      academies: academies.map((a) => ({
        id: a.id,
        name: a.name,
        status: a.status,
        subscription_plan: a.subscription_plan || "Non défini",
        enabled_features: a.enabled_features ?? [],
      })),
    };
  });

export const setAcademyModule = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      academyId: z.string().min(1).max(80),
      key: z.string().min(1).max(40),
      enabled: z.boolean(),
    })
  )
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    await requirePlatformOwner(service, context.user);
    const academy = await service.entities.Academy.get(data.academyId).catch(() => null);
    if (!academy) throw Object.assign(new Error("Académie introuvable"), { status: 404 });
    const mod = MODULE_CATALOG.find((m) => m.key === data.key);
    if (!mod) throw Object.assign(new Error("Module inconnu"), { status: 400 });
    const current = new Set(academy.enabled_features ?? []);
    if (data.enabled) {
      for (const req of mod.requires ?? []) {
        if (!current.has(req)) {
          const label = MODULE_CATALOG.find((m) => m.key === req)?.label ?? req;
          throw Object.assign(new Error(`Le module « ${mod.label} » nécessite « ${label} ».`), { status: 400 });
        }
      }
      current.add(data.key);
    } else {
      const dependents = MODULE_CATALOG.filter(
        (m) => (m.requires ?? []).includes(data.key) && current.has(m.key)
      );
      if (dependents.length > 0) {
        throw Object.assign(
          new Error(`Désactivez d'abord : ${dependents.map((d) => d.label).join(", ")}.`),
          { status: 400 }
        );
      }
      current.delete(data.key);
    }
    const next = [...current];
    await service.entities.Academy.update(academy.id, { enabled_features: next });
    await logActivity(service, context.user, {
      action: `Module « ${mod.label} » ${data.enabled ? "activé" : "désactivé"}`,
      target_type: "module",
      academy,
      details: `Module ${data.key}`,
    });
    return { ok: true, enabled_features: next };
  });

// ── Stockage et ressources ──────────────────────────────────────────────
export const getStorageAdmin = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const service = context.getBase44().asServiceRole;
    await requirePlatformOwner(service, context.user);
    const academies = page(await service.entities.Academy.list({ limit: 300 }));
    const rows = academies
      .map((a) => ({
        id: a.id,
        name: a.name,
        status: a.status,
        storage_quota: a.storage_quota ?? 0,
        ai_monthly_quota: a.ai_monthly_quota ?? 0,
      }))
      .sort((a, b) => b.storage_quota - a.storage_quota);
    return { rows, total_quota: sum(rows, (r) => r.storage_quota) };
  });

// ── Intégrations ────────────────────────────────────────────────────────
export const getIntegrationsAdmin = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const service = context.getBase44().asServiceRole;
    await requirePlatformOwner(service, context.user);
    const settings = await getSettings(service);
    return {
      items: [
        {
          key: "ia",
          name: "Passerelle IA (mentor, agents, assistant)",
          status: "actif",
          detail: "Fournie par la plateforme, sans clé à configurer. Consommation suivie dans « Consommation IA ».",
        },
        {
          key: "paiement",
          name: "Paiement en ligne",
          status: "non activé",
          detail: "Aucun prestataire de paiement n'est branché. Les réservations et abonnements restent en mode simulé.",
        },
        {
          key: "email",
          name: "E-mails transactionnels",
          status: settings?.contact_email ? "à vérifier" : "non configuré",
          detail: "Aucune communication externe n'est envoyée automatiquement pour le moment.",
        },
        {
          key: "domaine",
          name: "Domaines personnalisés",
          status: "non activé",
          detail: "Le champ domaine est préparé sur chaque académie mais aucun domaine n'est encore connecté.",
        },
        {
          key: "connecteurs",
          name: "Connecteurs externes (OAuth)",
          status: "aucun",
          detail: "Aucun connecteur n'est autorisé pour cette application.",
        },
      ],
    };
  });

// ── Assistance et tickets ───────────────────────────────────────────────
export const getTicketsAdmin = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const service = context.getBase44().asServiceRole;
    await requirePlatformOwner(service, context.user);
    const [ticketsRes, academiesRes] = await Promise.all([
      service.entities.SupportTicket.list({ sort: "-created_date", limit: 300 }),
      service.entities.Academy.list({ limit: 300 }),
    ]);
    return {
      tickets: page(ticketsRes),
      academies: page(academiesRes).map((a) => ({ id: a.id, name: a.name })),
    };
  });

export const createTicketAdmin = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      academyId: z.string().min(1).max(80),
      requester_name: z.string().min(2).max(80),
      requester_email: z.string().email().max(120),
      subject: z.string().min(3).max(140),
      description: z.string().min(3).max(2000),
      category: z.enum(["technique", "facturation", "pédagogie", "commercial", "autre"]),
      priority: z.enum(["basse", "normale", "haute", "urgente"]),
    })
  )
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    await requirePlatformOwner(service, context.user);
    const academy = await service.entities.Academy.get(data.academyId).catch(() => null);
    if (!academy) throw Object.assign(new Error("Académie introuvable"), { status: 404 });
    const now = new Date().toISOString();
    const created = await service.entities.SupportTicket.create({
      academy_id: academy.id,
      academy_name: academy.name,
      requester_name: data.requester_name,
      requester_email: data.requester_email,
      subject: data.subject,
      description: data.description,
      category: data.category,
      priority: data.priority,
      status: "nouveau",
      assignee: context.user.email,
      replies: [],
      date: now,
      last_update: now,
    });
    await logActivity(service, context.user, {
      action: "Création d'un ticket d'assistance",
      target_type: "academy",
      academy,
      details: data.subject,
    });
    return { id: created.id };
  });

export const updateTicketAdmin = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().min(1).max(80),
      status: z.enum(["nouveau", "en_cours", "en_attente", "resolu", "ferme"]).optional(),
      assignee: z.string().max(120).optional(),
    })
  )
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    await requirePlatformOwner(service, context.user);
    const ticket = await service.entities.SupportTicket.get(data.id).catch(() => null);
    if (!ticket) throw Object.assign(new Error("Ticket introuvable"), { status: 404 });
    const patch = { last_update: new Date().toISOString() };
    if (data.status) patch.status = data.status;
    if (data.assignee !== undefined) patch.assignee = data.assignee;
    await service.entities.SupportTicket.update(data.id, patch);
    if (data.status) {
      await logActivity(service, context.user, {
        action: `Ticket « ${ticket.subject} » → ${data.status}`,
        target_type: "academy",
        details: `Ticket ${ticket.id}`,
      });
    }
    return { ok: true };
  });

export const replyTicketAdmin = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(80), message: z.string().min(1).max(2000) }))
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    await requirePlatformOwner(service, context.user);
    const ticket = await service.entities.SupportTicket.get(data.id).catch(() => null);
    if (!ticket) throw Object.assign(new Error("Ticket introuvable"), { status: 404 });
    const reply = {
      author: context.user.email,
      message: data.message,
      at: new Date().toISOString(),
    };
    const replies = [...(ticket.replies ?? []), reply];
    await service.entities.SupportTicket.update(data.id, {
      replies,
      last_update: reply.at,
      status: ticket.status === "nouveau" ? "en_cours" : ticket.status,
    });
    return { ok: true };
  });

// ── Notifications ───────────────────────────────────────────────────────
export const getNotificationsAdmin = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const service = context.getBase44().asServiceRole;
    await requirePlatformOwner(service, context.user);
    const [settings, m, logsRes, ticketsRes] = await Promise.all([
      getSettings(service),
      buildPlatformMetrics(service, {}),
      service.entities.AIUsageLog.list({ limit: 3000 }),
      service.entities.SupportTicket.list({ limit: 300 }),
    ]);
    const alerts = [];
    m.expiring.forEach((e) => {
      alerts.push({
        id: `exp-${e.id}`,
        kind: e.status === "essai" ? "trial" : "renewal",
        title: e.status === "essai" ? `Fin d'essai — ${e.academy_name}` : `Renouvellement — ${e.academy_name}`,
        detail: `${e.plan_name} · échéance le ${String(e.date).slice(0, 10)}`,
      });
    });
    m.subscriptions
      .filter((s) => s.status === "retard")
      .forEach((s) => {
        const a = m.academies.find((x) => x.id === s.academy_id);
        alerts.push({
          id: `late-${s.id}`,
          kind: "unpaid",
          title: `Impayé — ${a?.name ?? "Académie"}`,
          detail: `${s.plan_name} · ${Number(s.amount_fcfa || 0).toLocaleString("fr-FR")} FCFA`,
        });
      });
    const prefix = monthPrefix();
    const logs = page(logsRes).filter((l) => String(l.date ?? "").startsWith(prefix) && l.status === "ok");
    m.academies.forEach((a) => {
      const used = logs.filter((l) => l.academy_id === a.id).length;
      const quota = a.ai_monthly_quota ?? 0;
      if (!quota || used === 0) return;
      const pct = Math.round((used / quota) * 100);
      if (pct >= 70) {
        alerts.push({
          id: `quota-${a.id}`,
          kind: "quota",
          title: `Quota IA à ${pct} % — ${a.name}`,
          detail: `${used} requêtes sur ${quota} ce mois-ci`,
        });
      }
    });
    const openTickets = page(ticketsRes).filter((t) => ["nouveau", "en_cours"].includes(t.status));
    if (openTickets.length > 0) {
      alerts.push({
        id: "tickets",
        kind: "ticket",
        title: `${openTickets.length} ticket(s) à traiter`,
        detail: "Voir la rubrique Assistance et tickets",
      });
    }
    return { alerts, settings };
  });

// ── Sécurité ────────────────────────────────────────────────────────────
export const getSecurityAdmin = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const service = context.getBase44().asServiceRole;
    await requirePlatformOwner(service, context.user);
    const [settings, usersRes, logsRes] = await Promise.all([
      getSettings(service),
      service.entities.User.list(),
      service.entities.ActivityLog.list({ sort: "-date", limit: 300 }),
    ]);
    const admins = page(usersRes)
      .filter((u) => u.role === "admin")
      .map((u) => ({ id: u.id, email: u.email, full_name: u.full_name || "" }));
    const logs = page(logsRes)
      .filter((l) => ["security", "access"].includes(l.target_type))
      .slice(0, 40);
    return { ownerEmail: settings?.owner_email ?? "", admins, logs };
  });
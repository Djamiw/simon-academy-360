// Fonctions serveur de l'espace super administrateur (MentorIA).
// Chaque fonction vérifie l'accès propriétaire côté serveur (requirePlatformOwner) :
// rôle plateforme "admin" + e-mail propriétaire enregistré. Le rôle ACADEMY_OWNER
// d'une académie ne donne jamais accès à cet espace.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { DEFAULT_TEMPLATE_ID, prestigeDefaults } from "@/lib/academyTheme";
import {
  ACADEMY_STATUSES,
  AGENT_CATALOG,
  MODULE_CATALOG,
  isPlatformAdmin,
  requirePlatformOwner,
} from "@/lib/tenant.server";
import {
  addDays,
  buildPlatformMetrics,
  ensurePlans,
  executiveBrief,
  getSettings,
  invalidatePlansCache,
  invalidateSettingsCache,
  logActivity,
  monthlyOf,
  slugify,
  uniqueSlug,
} from "@/lib/platform.server";

const page = (res) => (Array.isArray(res) ? res : res?.items ?? []);

// Champs qu'un super administrateur peut écrire sur une académie.
const ACADEMY_WRITABLE = [
  "name", "slug", "legal_name", "tagline", "description", "sector", "logo_url", "favicon_url",
  "cover_image_url", "primary_color", "secondary_color", "accent_color", "background_color",
  "text_color", "heading_font", "body_font", "social_links", "coach_name", "coach_photo_url",
  "coach_biography", "owner_name", "owner_email", "contact_email", "contact_phone", "country",
  "city", "timezone", "currency", "default_language", "custom_domain", "ai_assistant_name",
  "ai_assistant_avatar", "ai_direction_name", "ai_tone", "ai_style", "ai_language",
  "ai_expertise", "ai_instructions", "ai_limits", "enabled_agents", "subscription_plan",
  "billing_cycle", "setup_fee_fcfa", "discount_percent", "trial_end_date", "next_renewal_date",
  "max_students", "max_collaborators", "ai_monthly_quota", "storage_quota", "enabled_features",
  "setup_step", "status",
  // Moteur de thème « Prestige » (personnalisation visuelle de la vitrine).
  "template_id", "theme_settings", "typography_settings", "hero_settings", "section_visibility",
  "section_order", "media_settings", "navigation_settings", "secondary_photo_url",
];

const pickWritable = (draft) => {
  const out = {};
  ACADEMY_WRITABLE.forEach((key) => {
    if (draft?.[key] !== undefined) out[key] = draft[key];
  });
  return out;
};

const rangeInput = z
  .object({
    from: z.string().optional(),
    to: z.string().optional(),
  })
  .optional();

export const getSuperAdminContext = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const service = context.getBase44().asServiceRole;
    const settings = await getSettings(service);
    const ownerEmail = String(settings?.owner_email ?? "").trim().toLowerCase();
    const email = String(context.user.email ?? "").trim().toLowerCase();
    const isAdmin = isPlatformAdmin(context.user);
    const allowed = isAdmin && ownerEmail !== "" && ownerEmail === email;
    return {
      allowed,
      needsClaim: isAdmin && ownerEmail === "",
      isPlatformAdmin: isAdmin,
      ownerEmail: settings?.owner_email ?? "",
      companyName: settings?.company_name || "MentorIA",
      user: {
        email: context.user.email,
        full_name: context.user.full_name ?? "",
        first_name: String(context.user.full_name ?? "").trim().split(/\s+/)[0] || "",
      },
    };
  });

export const claimPlatformOwnership = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const service = context.getBase44().asServiceRole;
    if (!isPlatformAdmin(context.user)) {
      throw Object.assign(new Error("Réservé au propriétaire de la plateforme"), { status: 403 });
    }
    let settings = await getSettings(service, { fresh: true });
    if (settings?.owner_email) {
      throw Object.assign(new Error("Le compte propriétaire est déjà configuré"), { status: 403 });
    }
    if (!settings) {
      settings = await service.entities.PlatformSettings.create({
        company_name: "MentorIA",
        currency: "FCFA",
        language: "fr",
        timezone: "Africa/Ouagadougou",
        default_trial_days: 14,
        default_ai_quota: 500,
        default_storage_quota: 5,
        alert_thresholds: [70, 90, 100],
        notify_email: false,
        notify_quota: true,
        notify_tickets: true,
      });
    }
    await service.entities.PlatformSettings.update(settings.id, {
      owner_email: context.user.email,
    });
    invalidateSettingsCache();
    await logActivity(service, context.user, {
      action: "Initialisation du compte propriétaire de la plateforme",
      target_type: "security",
      details: `Propriétaire enregistré : ${context.user.email}`,
    });
    return { ok: true };
  });

export const getOverview = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ range: rangeInput }))
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    await requirePlatformOwner(service, context.user);
    await ensurePlans(service);
    const metrics = await buildPlatformMetrics(service, data.range ?? {});
    const { academies, subscriptions, plans, ...rest } = metrics;
    return { ...rest, plansCount: plans.length };
  });

export const listAcademiesAdmin = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      search: z.string().max(80).optional(),
      country: z.string().max(60).optional(),
      status: z.string().max(30).optional(),
      plan: z.string().max(40).optional(),
      sort: z.enum(["recent", "ancien", "revenus", "etudiants"]).optional(),
    })
  )
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    await requirePlatformOwner(service, context.user);
    await ensurePlans(service);
    const [academiesRes, subsRes, plansRes, studentsRes, membersRes, coursesRes, aiRes] =
      await Promise.all([
        service.entities.Academy.list({ limit: 300 }),
        service.entities.AcademySubscription.list({ limit: 500 }),
        service.entities.SubscriptionPlan.list({ limit: 100 }),
        service.entities.StudentProfile.aggregate({ query: {}, groupBy: "academy_id" }),
        service.entities.AcademyMembership.aggregate({ query: {}, groupBy: "academy_id" }),
        service.entities.Course.aggregate({ query: {}, groupBy: "academy_id" }),
        service.entities.AIUsageLog.aggregate({ query: { status: "ok" }, groupBy: "academy_id" }),
      ]);
    const toMap = (agg) => Object.fromEntries((agg?.rows ?? []).map((r) => [r.academy_id, r.count]));
    const studentMap = toMap(studentsRes);
    const memberMap = toMap(membersRes);
    const courseMap = toMap(coursesRes);
    const aiMap = toMap(aiRes);
    const subs = page(subsRes);

    let rows = page(academiesRes).map((a) => {
      const sub = subs.find((s) => s.academy_id === a.id && ["active", "essai", "retard"].includes(s.status));
      return {
        id: a.id,
        name: a.name,
        slug: a.slug,
        logo_url: a.logo_url,
        owner_name: a.owner_name,
        owner_email: a.owner_email,
        country: a.country,
        city: a.city,
        custom_domain: a.custom_domain,
        created_date: a.created_date,
        subscription_plan: a.subscription_plan,
        plan_name: sub?.plan_name ?? a.subscription_plan ?? "Non défini",
        students: studentMap[a.id] ?? 0,
        collaborators: memberMap[a.id] ?? 0,
        courses: courseMap[a.id] ?? 0,
        ai_used: aiMap[a.id] ?? 0,
        ai_quota: a.ai_monthly_quota ?? 0,
        storage_quota: a.storage_quota ?? null,
        renewal_date: sub?.renewal_date ?? a.next_renewal_date ?? null,
        trial_end_date: sub?.trial_end_date ?? a.trial_end_date ?? null,
        mrr: sub && sub.status === "active" ? Math.round(monthlyOf(sub)) : 0,
        status: a.status,
      };
    });

    const search = String(data.search ?? "").trim().toLowerCase();
    if (search) rows = rows.filter((r) => r.name.toLowerCase().includes(search));
    if (data.country) rows = rows.filter((r) => r.country === data.country);
    if (data.status) rows = rows.filter((r) => r.status === data.status);
    if (data.plan) rows = rows.filter((r) => r.subscription_plan === data.plan);

    const sort = data.sort ?? "recent";
    if (sort === "ancien") rows.sort((a, b) => String(a.created_date).localeCompare(String(b.created_date)));
    else if (sort === "revenus") rows.sort((a, b) => b.mrr - a.mrr);
    else if (sort === "etudiants") rows.sort((a, b) => b.students - a.students);
    else rows.sort((a, b) => String(b.created_date).localeCompare(String(a.created_date)));

    const countries = Array.from(new Set(page(academiesRes).map((a) => a.country).filter(Boolean))).sort();
    return { rows, countries, statuses: ACADEMY_STATUSES, plans: page(plansRes) };
  });

export const getAcademyAdmin = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(80) }))
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    await requirePlatformOwner(service, context.user);
    await ensurePlans(service);
    const academy = await service.entities.Academy.get(data.id).catch(() => null);
    if (!academy) return null;
    const [subsRes, membersRes, studentsRes, coursesRes, aiRes, activityRes, plansRes] =
      await Promise.all([
        service.entities.AcademySubscription.filter({ academy_id: academy.id }, { sort: "-created_date", limit: 50 }),
        service.entities.AcademyMembership.filter({ academy_id: academy.id }, { sort: "-created_date", limit: 200 }),
        service.entities.StudentProfile.aggregate({ query: { academy_id: academy.id }, groupBy: "academy_id" }),
        service.entities.Course.aggregate({ query: { academy_id: academy.id }, groupBy: "academy_id" }),
        service.entities.AIUsageLog.aggregate({ query: { academy_id: academy.id, status: "ok" }, groupBy: "academy_id" }),
        service.entities.ActivityLog.filter({ academy_id: academy.id }, { sort: "-date", limit: 30 }),
        service.entities.SubscriptionPlan.list({ limit: 100 }),
      ]);
    const members = page(membersRes);
    return {
      academy,
      subscriptions: page(subsRes),
      members: members.map((m) => ({
        id: m.id,
        user_email: m.user_email,
        user_id: m.user_id,
        academy_role: m.academy_role,
        status: m.status,
      })),
      counts: {
        students: studentsRes?.rows?.[0]?.count ?? 0,
        courses: coursesRes?.rows?.[0]?.count ?? 0,
        collaborators: members.filter((m) => m.academy_role !== "STUDENT").length,
        ai_used: aiRes?.rows?.[0]?.count ?? 0,
      },
      activity: page(activityRes),
      plans: page(plansRes),
      modules: MODULE_CATALOG,
      agents: AGENT_CATALOG,
    };
  });

// Enregistre un brouillon (création ou mise à jour). Aucune académie n'est
// publiée : le statut reste "brouillon" jusqu'à la création explicite.
export const saveAcademyDraft = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ draft: z.object({ id: z.string().max(80).optional() }).passthrough() }))
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    await requirePlatformOwner(service, context.user);
    const fields = pickWritable(data.draft);
    const payload = {
      ...fields,
      status: "brouillon",
      setup_step: Number(fields.setup_step ?? 1),
      updated_at: new Date().toISOString(),
    };
    if (!payload.name) payload.name = "Nouvelle académie";
    if (!payload.slug) payload.slug = await uniqueSlug(service, payload.name, data.draft.id);
    // Toute nouvelle académie démarre sur le modèle graphique Prestige.
    if (!payload.template_id) payload.template_id = DEFAULT_TEMPLATE_ID;

    if (data.draft.id) {
      const existing = await service.entities.Academy.get(data.draft.id).catch(() => null);
      if (existing) {
        if (!["brouillon", "configuration"].includes(existing.status)) {
          return { id: existing.id, slug: existing.slug, locked: true };
        }
        await service.entities.Academy.update(existing.id, payload);
        return { id: existing.id, slug: payload.slug ?? existing.slug, locked: false };
      }
    }
    const created = await service.entities.Academy.create({
      ...payload,
      created_at: new Date().toISOString(),
    });
    return { id: created.id, slug: created.slug, locked: false };
  });

// Création définitive : académie privée en essai ou en configuration, jamais
// publiée. L'invitation du responsable est préparée mais aucun e-mail n'est envoyé.
export const createAcademyFromDraft = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ draft: z.object({ id: z.string().max(80).optional() }).passthrough() }))
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    await requirePlatformOwner(service, context.user);
    await ensurePlans(service);
    const draft = data.draft;
    const fields = pickWritable(draft);
    if (!fields.name || String(fields.name).trim().length < 2) {
      throw new Error("Le nom de l'académie est obligatoire");
    }

    // Anti-duplication (double clic) : une académie déjà créée n'est jamais recréée.
    let existing = null;
    if (draft.id) {
      existing = await service.entities.Academy.get(draft.id).catch(() => null);
      if (existing && !["brouillon", "configuration"].includes(existing.status)) {
        return { id: existing.id, slug: existing.slug, alreadyCreated: true };
      }
    }

    const plans = page(await service.entities.SubscriptionPlan.list({ limit: 100 }));
    const plan = plans.find((p) => p.code === fields.subscription_plan) ?? plans.find((p) => p.is_active) ?? null;
    const cycle = fields.billing_cycle === "annuel" ? "annuel" : "mensuel";
    const trialDays = Number(draft.trial_days ?? plan?.trial_days ?? 14);
    const discount = Number(fields.discount_percent ?? 0);
    const setupFee = Number(fields.setup_fee_fcfa ?? plan?.setup_fee_fcfa ?? 0);
    const amount = plan ? (cycle === "annuel" ? plan.yearly_price_fcfa : plan.monthly_price_fcfa) : 0;

    const allowedModules = plan ? new Set(plan.modules ?? []) : null;
    const features = (Array.isArray(fields.enabled_features) ? fields.enabled_features : []).filter((k) => {
      if (!MODULE_CATALOG.some((m) => m.key === k)) return false;
      if (!allowedModules) return true;
      return allowedModules.has(k);
    });
    const now = new Date();
    const trialEnd = trialDays > 0 ? addDays(now, trialDays) : null;
    const renewal = addDays(now, cycle === "annuel" ? 365 : 30);

    const slug = await uniqueSlug(service, fields.slug || fields.name, existing?.id);
    const payload = {
      ...fields,
      slug,
      status: trialDays > 0 ? "essai" : "configuration",
      subscription_plan: plan?.code ?? fields.subscription_plan ?? "essentiel",
      subscription_status: trialDays > 0 ? "essai" : "brouillon",
      billing_cycle: cycle,
      setup_fee_fcfa: setupFee,
      discount_percent: discount,
      trial_end_date: trialEnd ?? "",
      next_renewal_date: trialEnd ?? renewal,
      max_students: Number(fields.max_students ?? plan?.max_students ?? 100),
      max_collaborators: Number(fields.max_collaborators ?? plan?.max_collaborators ?? 2),
      ai_monthly_quota: Number(fields.ai_monthly_quota ?? plan?.ai_quota ?? 300),
      storage_quota: Number(fields.storage_quota ?? plan?.storage_quota ?? 2),
      enabled_features: features,
      enabled_agents: Array.isArray(fields.enabled_agents) ? fields.enabled_agents : [],
      setup_step: 7,
      updated_at: now.toISOString(),
    };

    let academy;
    if (existing) {
      academy = await service.entities.Academy.update(existing.id, payload);
      academy = { ...existing, ...payload };
    } else {
      academy = await service.entities.Academy.create({ ...payload, created_at: now.toISOString() });
    }

    // Abonnement (brouillon ou essai) — aucune facturation réelle.
    const subscription = await service.entities.AcademySubscription.create({
      academy_id: academy.id,
      plan_id: plan?.id ?? "",
      plan_code: plan?.code ?? payload.subscription_plan,
      plan_name: plan?.name ?? payload.subscription_plan,
      billing_cycle: cycle,
      amount_fcfa: amount,
      setup_fee_fcfa: setupFee,
      discount_percent: discount,
      status: trialDays > 0 ? "essai" : "brouillon",
      started_at: now.toISOString(),
      trial_end_date: trialEnd ?? "",
      renewal_date: trialEnd ?? renewal,
      created_by: context.user.email,
    });

    // Responsable : adhésion ACADEMY_OWNER au statut "invité" (invitation non envoyée).
    if (fields.owner_email) {
      const already = page(
        await service.entities.AcademyMembership.filter(
          { academy_id: academy.id, user_email: fields.owner_email },
          { limit: 1 }
        )
      )[0];
      if (!already) {
        await service.entities.AcademyMembership.create({
          academy_id: academy.id,
          user_email: fields.owner_email,
          academy_role: "ACADEMY_OWNER",
          status: "invité",
          permissions: [],
          invited_by: context.user.email,
        });
      }
    }

    // Agents IA sélectionnés : modèles vierges, aucune donnée partagée.
    const selectedAgents = AGENT_CATALOG.filter((a) => payload.enabled_agents.includes(a.key));
    for (let i = 0; i < selectedAgents.length; i += 1) {
      const tpl = selectedAgents[i];
      await service.entities.AIAgent.create({
        academy_id: academy.id,
        key: tpl.key,
        name: tpl.name,
        mission: tpl.mission,
        icon: tpl.icon,
        capabilities: tpl.capabilities,
        status: "actif",
        order: i + 1,
      });
    }

    await logActivity(service, context.user, {
      action: existing ? "Création définitive d'une académie (depuis un brouillon)" : "Création d'une académie",
      target_type: "academy",
      academy,
      details: `Formule : ${subscription.plan_name} (${cycle}). Statut : ${payload.status}. ${features.length} module(s) activé(s).`,
    });

    return { id: academy.id, slug: academy.slug, alreadyCreated: false };
  });

// Migration douce vers le modèle Prestige : n'écrit que les réglages encore
// absents, sans jamais toucher aux contenus, couleurs ou personnalisations
// existantes de l'académie.
export const applyPrestigeTemplate = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(80) }))
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    await requirePlatformOwner(service, context.user);
    const academy = await service.entities.Academy.get(data.id).catch(() => null);
    if (!academy) throw new Error("Académie introuvable");
    const defaults = prestigeDefaults(academy);
    const hasKeys = (obj) => obj && typeof obj === "object" && Object.keys(obj).length > 0;
    const patch = {
      template_id: academy.template_id || defaults.template_id,
      section_order: Array.isArray(academy.section_order) && academy.section_order.length ? academy.section_order : defaults.section_order,
      section_visibility: hasKeys(academy.section_visibility) ? academy.section_visibility : defaults.section_visibility,
      typography_settings: hasKeys(academy.typography_settings) ? academy.typography_settings : defaults.typography_settings,
      media_settings: hasKeys(academy.media_settings) ? academy.media_settings : defaults.media_settings,
      updated_at: new Date().toISOString(),
    };
    await service.entities.Academy.update(academy.id, patch);
    await logActivity(service, context.user, {
      action: "Modèle Prestige appliqué",
      target_type: "academy",
      academy,
      details: "Réglages par défaut du modèle ajoutés (aucun contenu modifié)",
    });
    return { id: academy.id };
  });

export const updateAcademyAdmin = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(80), patch: z.object({}).passthrough() }))
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    await requirePlatformOwner(service, context.user);
    const academy = await service.entities.Academy.get(data.id).catch(() => null);
    if (!academy) throw new Error("Académie introuvable");
    const patch = pickWritable(data.patch);
    delete patch.status;
    delete patch.slug;

    const changes = [];
    if (patch.enabled_features && Array.isArray(patch.enabled_features)) {
      const before = new Set(academy.enabled_features ?? []);
      const after = new Set(patch.enabled_features);
      after.forEach((k) => !before.has(k) && changes.push(`module activé : ${k}`));
      before.forEach((k) => !after.has(k) && changes.push(`module désactivé : ${k}`));
    }
    if (patch.ai_monthly_quota !== undefined && Number(patch.ai_monthly_quota) !== academy.ai_monthly_quota) {
      changes.push(`quota IA : ${academy.ai_monthly_quota ?? 0} → ${Number(patch.ai_monthly_quota)}`);
    }
    if (patch.subscription_plan && patch.subscription_plan !== academy.subscription_plan) {
      changes.push(`formule : ${academy.subscription_plan ?? "—"} → ${patch.subscription_plan}`);
    }
    if (patch.name && patch.name !== academy.name) changes.push(`nom : ${academy.name} → ${patch.name}`);

    patch.updated_at = new Date().toISOString();
    await service.entities.Academy.update(academy.id, patch);

    const targetType = changes.some((c) => c.startsWith("quota"))
      ? "quota"
      : changes.some((c) => c.startsWith("module"))
        ? "module"
        : "academy";
    await logActivity(service, context.user, {
      action: "Modification de la configuration d'une académie",
      target_type: targetType,
      academy,
      details: changes.join(" ; ") || "Mise à jour des informations de l'académie",
    });
    return { ok: true };
  });

export const setAcademyStatus = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().min(1).max(80),
      status: z.enum(["active", "suspendue", "archivée", "essai", "configuration"]),
    })
  )
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    await requirePlatformOwner(service, context.user);
    const academy = await service.entities.Academy.get(data.id).catch(() => null);
    if (!academy) throw new Error("Académie introuvable");
    await service.entities.Academy.update(academy.id, {
      status: data.status,
      subscription_status: data.status,
      updated_at: new Date().toISOString(),
    });
    const subs = page(
      await service.entities.AcademySubscription.filter({ academy_id: academy.id }, { limit: 20 })
    ).filter((s) => ["active", "essai", "retard"].includes(s.status));
    for (const sub of subs) {
      const next = data.status === "active" ? "active" : data.status === "suspendue" ? "suspendue" : data.status === "archivée" ? "archivée" : sub.status;
      if (next !== sub.status) await service.entities.AcademySubscription.update(sub.id, { status: next });
    }
    const labels = {
      active: "Activation",
      suspendue: "Suspension",
      archivée: "Archivage",
      essai: "Remise en période d'essai",
      configuration: "Retour en configuration",
    };
    await logActivity(service, context.user, {
      action: `${labels[data.status] ?? "Changement de statut"} d'une académie`,
      target_type: "academy",
      academy,
      details: `Statut : ${academy.status} → ${data.status}`,
    });
    return { ok: true };
  });

export const listPlansAdmin = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const service = context.getBase44().asServiceRole;
    await requirePlatformOwner(service, context.user);
    await ensurePlans(service);
    const plans = page(await service.entities.SubscriptionPlan.list({ limit: 100 }));
    plans.sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
    return { plans, modules: MODULE_CATALOG };
  });

export const savePlanAdmin = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      plan: z
        .object({
          id: z.string().max(80).optional(),
          code: z.string().min(2).max(40),
          name: z.string().min(2).max(60),
        })
        .passthrough(),
    })
  )
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    await requirePlatformOwner(service, context.user);
    const allowed = [
      "code", "name", "description", "monthly_price_fcfa", "yearly_price_fcfa", "setup_fee_fcfa",
      "trial_days", "max_students", "max_collaborators", "ai_quota", "storage_quota", "modules",
      "highlights", "is_active", "is_custom", "order",
    ];
    const payload = {};
    allowed.forEach((k) => {
      if (data.plan[k] !== undefined) payload[k] = data.plan[k];
    });
    payload.code = slugify(payload.code);
    let saved;
    if (data.plan.id) {
      saved = await service.entities.SubscriptionPlan.update(data.plan.id, payload);
    } else {
      const existing = page(
        await service.entities.SubscriptionPlan.filter({ code: payload.code }, { limit: 1 })
      )[0];
      if (existing) {
        saved = await service.entities.SubscriptionPlan.update(existing.id, payload);
      } else {
        saved = await service.entities.SubscriptionPlan.create(payload);
      }
    }
    invalidatePlansCache();
    await logActivity(service, context.user, {
      action: data.plan.id ? "Modification d'une offre tarifaire" : "Création d'une offre tarifaire",
      target_type: "plan",
      details: `${payload.name} — ${payload.monthly_price_fcfa ?? 0} FCFA/mois, ${payload.max_students ?? "—"} étudiants max.`,
    });
    return { id: saved.id };
  });

export const assignSubscription = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      academyId: z.string().min(1).max(80),
      planId: z.string().min(1).max(80),
      billing_cycle: z.enum(["mensuel", "annuel"]),
      trial_days: z.number().int().min(0).max(365),
      discount_percent: z.number().min(0).max(100),
      notes: z.string().max(300).optional(),
    })
  )
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    await requirePlatformOwner(service, context.user);
    const academy = await service.entities.Academy.get(data.academyId).catch(() => null);
    if (!academy) throw new Error("Académie introuvable");
    const plan = await service.entities.SubscriptionPlan.get(data.planId).catch(() => null);
    if (!plan) throw new Error("Offre introuvable");

    const previous = page(
      await service.entities.AcademySubscription.filter({ academy_id: academy.id }, { limit: 30 })
    ).filter((s) => ["active", "essai", "retard"].includes(s.status));
    for (const old of previous) {
      await service.entities.AcademySubscription.update(old.id, { status: "archivée" });
    }

    const now = new Date();
    const amount = data.billing_cycle === "annuel" ? plan.yearly_price_fcfa : plan.monthly_price_fcfa;
    const trialEnd = data.trial_days > 0 ? addDays(now, data.trial_days) : null;
    const renewal = trialEnd ?? addDays(now, data.billing_cycle === "annuel" ? 365 : 30);
    const subStatus = data.trial_days > 0 ? "essai" : "active";

    await service.entities.AcademySubscription.create({
      academy_id: academy.id,
      plan_id: plan.id,
      plan_code: plan.code,
      plan_name: plan.name,
      billing_cycle: data.billing_cycle,
      amount_fcfa: amount,
      setup_fee_fcfa: plan.setup_fee_fcfa ?? 0,
      discount_percent: data.discount_percent,
      status: subStatus,
      started_at: now.toISOString(),
      trial_end_date: trialEnd ?? "",
      renewal_date: renewal,
      notes: data.notes ?? "",
      created_by: context.user.email,
    });

    const keepStatus = ["brouillon", "configuration"].includes(academy.status)
      ? academy.status
      : subStatus === "essai"
        ? "essai"
        : "active";

    const allowed = new Set(plan.modules ?? []);
    await service.entities.Academy.update(academy.id, {
      subscription_plan: plan.code,
      subscription_status: subStatus,
      billing_cycle: data.billing_cycle,
      discount_percent: data.discount_percent,
      setup_fee_fcfa: plan.setup_fee_fcfa ?? 0,
      trial_end_date: trialEnd ?? "",
      next_renewal_date: renewal,
      max_students: plan.max_students,
      max_collaborators: plan.max_collaborators,
      ai_monthly_quota: plan.ai_quota,
      storage_quota: plan.storage_quota,
      enabled_features: (academy.enabled_features ?? []).filter((k) => allowed.has(k)),
      status: keepStatus,
      updated_at: now.toISOString(),
    });

    await logActivity(service, context.user, {
      action: "Modification d'un abonnement",
      target_type: "subscription",
      academy,
      details: `Formule : ${academy.subscription_plan ?? "—"} → ${plan.name} (${data.billing_cycle}), ${data.trial_days} jour(s) d'essai, remise ${data.discount_percent} %.`,
    });
    return { ok: true };
  });

export const listSubscriptionsAdmin = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const service = context.getBase44().asServiceRole;
    await requirePlatformOwner(service, context.user);
    await ensurePlans(service);
    const [subsRes, academiesRes, plansRes] = await Promise.all([
      service.entities.AcademySubscription.list({ sort: "-created_date", limit: 200 }),
      service.entities.Academy.list({ limit: 300 }),
      service.entities.SubscriptionPlan.list({ limit: 100 }),
    ]);
    const academies = page(academiesRes);
    const rows = page(subsRes).map((s) => {
      const a = academies.find((x) => x.id === s.academy_id);
      return { ...s, academy_name: a?.name ?? "Académie", academy_status: a?.status ?? "" };
    });
    return { rows, academies: academies.map((a) => ({ id: a.id, name: a.name, subscription_plan: a.subscription_plan })), plans: page(plansRes) };
  });

export const getFinancesAdmin = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ range: rangeInput }))
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    await requirePlatformOwner(service, context.user);
    const metrics = await buildPlatformMetrics(service, data.range ?? {});
    const expenses = page(
      await service.entities.PlatformExpense.list({ sort: "-date", limit: 200 })
    );
    return {
      finance: metrics.finance,
      revenueSeries: metrics.revenueSeries,
      expenseSeries: metrics.expenseSeries,
      revenuePerAcademy: metrics.revenuePerAcademy,
      expiring: metrics.expiring,
      subscriptions: metrics.subscriptions.map((s) => {
        const a = metrics.academies.find((x) => x.id === s.academy_id);
        return { ...s, academy_name: a?.name ?? "Académie" };
      }),
      expenses,
      range: metrics.range,
    };
  });

export const addPlatformExpense = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      label: z.string().min(2).max(100),
      category: z.enum(["ia", "stockage", "video", "infrastructure", "marketing", "autre"]),
      amount_fcfa: z.number().min(0).max(100000000),
      date: z.string().min(4).max(40),
      note: z.string().max(300).optional(),
    })
  )
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    await requirePlatformOwner(service, context.user);
    const created = await service.entities.PlatformExpense.create(data);
    await logActivity(service, context.user, {
      action: "Saisie d'une dépense de la plateforme",
      target_type: "settings",
      details: `${data.label} — ${data.amount_fcfa} FCFA (${data.category})`,
    });
    return { id: created.id };
  });

export const deletePlatformExpense = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(80) }))
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    await requirePlatformOwner(service, context.user);
    await service.entities.PlatformExpense.delete(data.id);
    return { ok: true };
  });

export const getAiConsumptionAdmin = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const service = context.getBase44().asServiceRole;
    await requirePlatformOwner(service, context.user);
    const [academiesRes, aiRes, settings, plansRes] = await Promise.all([
      service.entities.Academy.list({ limit: 300 }),
      service.entities.AIUsageLog.list({ limit: 3000 }),
      getSettings(service),
      service.entities.SubscriptionPlan.list({ limit: 100 }),
    ]);
    const academies = page(academiesRes);
    const logs = page(aiRes);
    const now = new Date();
    const monthPrefix = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;

    const rows = academies.map((a) => {
      const academyLogs = logs.filter((l) => l.academy_id === a.id && String(l.date ?? "").startsWith(monthPrefix));
      const ok = academyLogs.filter((l) => l.status === "ok");
      const byFeature = {};
      const byAgent = {};
      ok.forEach((l) => {
        byFeature[l.feature] = (byFeature[l.feature] ?? 0) + 1;
        if (l.agent_key) byAgent[l.agent_key] = (byAgent[l.agent_key] ?? 0) + 1;
      });
      const quota = a.ai_monthly_quota ?? 0;
      const used = ok.length;
      return {
        id: a.id,
        name: a.name,
        status: a.status,
        quota,
        used,
        blocked: academyLogs.filter((l) => l.status === "quota").length,
        percent: quota > 0 ? Math.round((used / quota) * 100) : null,
        byFeature,
        byAgent,
        features: a.enabled_features ?? [],
        modules: (a.enabled_features ?? []).filter((k) => ["mentor", "agents"].includes(k)),
        monthly: Array.from({ length: 6 }, (_, i) => {
          const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (5 - i), 1));
          const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
          return {
            mois: key,
            requetes: logs.filter((l) => l.academy_id === a.id && l.status === "ok" && String(l.date ?? "").startsWith(key)).length,
          };
        }),
      };
    });

    const costPerRequest = Number(settings?.ai_request_cost_fcfa ?? 0);
    rows.forEach((r) => {
      r.cost_estimate = costPerRequest > 0 ? r.used * costPerRequest : null;
    });

    return {
      rows: rows.sort((a, b) => b.used - a.used),
      thresholds: settings?.alert_thresholds ?? [70, 90, 100],
      costPerRequest,
      costSource: settings?.ai_cost_source ?? "",
      plans: page(plansRes),
      monthLabel: monthPrefix,
    };
  });

export const setAiQuota = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ academyId: z.string().min(1).max(80), quota: z.number().int().min(0).max(1000000) }))
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    await requirePlatformOwner(service, context.user);
    const academy = await service.entities.Academy.get(data.academyId).catch(() => null);
    if (!academy) throw new Error("Académie introuvable");
    await service.entities.Academy.update(academy.id, {
      ai_monthly_quota: data.quota,
      updated_at: new Date().toISOString(),
    });
    await logActivity(service, context.user, {
      action: "Modification d'un quota IA",
      target_type: "quota",
      academy,
      details: `Quota mensuel : ${academy.ai_monthly_quota ?? 0} → ${data.quota} requêtes`,
    });
    return { ok: true };
  });

export const listActivityAdmin = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ limit: z.number().int().min(10).max(300).optional() }))
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    await requirePlatformOwner(service, context.user);
    const rows = page(
      await service.entities.ActivityLog.list({ sort: "-date", limit: data.limit ?? 100 })
    );
    return { rows };
  });

export const getSettingsAdmin = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const service = context.getBase44().asServiceRole;
    await requirePlatformOwner(service, context.user);
    let settings = await getSettings(service, { fresh: true });
    if (!settings) {
      settings = await service.entities.PlatformSettings.create({
        company_name: "MentorIA",
        currency: "FCFA",
        language: "fr",
        timezone: "Africa/Ouagadougou",
        default_trial_days: 14,
        default_ai_quota: 500,
        default_storage_quota: 5,
        alert_thresholds: [70, 90, 100],
      });
      invalidateSettingsCache();
    }
    return { settings };
  });

export const updateSettingsAdmin = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ patch: z.object({}).passthrough() }))
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    await requirePlatformOwner(service, context.user);
    let settings = await getSettings(service, { fresh: true });
    if (!settings) {
      settings = await service.entities.PlatformSettings.create({ company_name: "MentorIA" });
    }
    const allowed = [
      "company_name", "logo_url", "contact_email", "contact_phone", "address", "currency",
      "language", "timezone", "billing_email", "billing_notes", "default_trial_days",
      "default_ai_quota", "default_storage_quota", "alert_thresholds", "ai_request_cost_fcfa",
      "ai_cost_source", "notify_email", "notify_quota", "notify_tickets",
    ];
    const patch = {};
    allowed.forEach((k) => {
      if (data.patch[k] !== undefined) patch[k] = data.patch[k];
    });
    await service.entities.PlatformSettings.update(settings.id, patch);
    invalidateSettingsCache();
    await logActivity(service, context.user, {
      action: "Modification des paramètres généraux",
      target_type: "settings",
      details: Object.keys(patch).join(", "),
    });
    return { ok: true };
  });

// Résumé déterministe de l'entreprise (sans appel IA) pour l'assistant.
export const getExecutiveBrief = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const service = context.getBase44().asServiceRole;
    await requirePlatformOwner(service, context.user);
    const metrics = await buildPlatformMetrics(service, {});
    return {
      brief: executiveBrief(metrics),
      counts: metrics.counts,
      finance: metrics.finance,
      expiring: metrics.expiring,
      aiPerAcademy: metrics.aiPerAcademy,
    };
  });

// MentorIA Executive : le modèle IA ne fait qu'interpréter le résumé
// déterministe. Aucune donnée privée d'étudiant, aucune action automatique.
export const askExecutive = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ question: z.string().min(3).max(600) }))
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    await requirePlatformOwner(service, context.user);
    const metrics = await buildPlatformMetrics(service, {});
    const brief = executiveBrief(metrics);
    const answer = await service.integrations.Core.InvokeLLM({
      prompt: `Tu es MentorIA Executive, l'assistant de direction de la dirigeante de la plateforme SaaS MentorIA (édition de logiciels en marque blanche pour académies et coachs).

Voici les indicateurs déterministes calculés par la plateforme à l'instant :
${brief}

Question de la dirigeante : « ${data.question} »

Consignes strictes :
- Réponds uniquement à partir des indicateurs ci-dessus. Reprends les chiffres exacts.
- Si une donnée nécessaire n'est pas disponible, dis-le clairement (« non renseigné ») au lieu de l'inventer.
- Ne confonds jamais les revenus de MentorIA (abonnements des académies) avec les revenus propres des académies.
- Tu ne modifies rien : tu ne peux ni facturer, ni changer un abonnement, ni envoyer d'e-mail. Propose seulement.
- Réponds en français, de façon concise et structurée (listes courtes). Termine par une recommandation prioritaire.`,
    });
    return { answer: typeof answer === "string" ? answer : "", brief };
  });

// Catalogue nécessaire à l'assistant de création (formules, modules, agents, valeurs par défaut).
export const getWizardCatalog = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const service = context.getBase44().asServiceRole;
    await requirePlatformOwner(service, context.user);
    await ensurePlans(service);
    const [plansRes, settings] = await Promise.all([
      service.entities.SubscriptionPlan.list({ limit: 100 }),
      getSettings(service),
    ]);
    const plans = page(plansRes).sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
    return {
      plans,
      modules: MODULE_CATALOG,
      agents: AGENT_CATALOG,
      defaults: {
        currency: settings?.currency ?? "FCFA",
        timezone: settings?.timezone ?? "Africa/Ouagadougou",
        language: settings?.language ?? "fr",
        trial_days: settings?.default_trial_days ?? 14,
        ai_quota: settings?.default_ai_quota ?? 500,
        storage_quota: settings?.default_storage_quota ?? 5,
      },
    };
  });

export const previewAcademyPublic = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(80) }))
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    await requirePlatformOwner(service, context.user);
    const academy = await service.entities.Academy.get(data.id).catch(() => null);
    if (!academy) return null;
    const [coursesRes, eventsRes, mediaRes, pathsRes] = await Promise.all([
      service.entities.Course.filter({ academy_id: academy.id, published: true }, { limit: 12 }),
      service.entities.Event.filter({ academy_id: academy.id }, { limit: 12 }),
      service.entities.MediaItem.filter({ academy_id: academy.id }, { limit: 60 }),
      service.entities.LearningPath.filter({ academy_id: academy.id }, { limit: 6 }),
    ]);
    // Champs publics uniquement : jamais de données privées d'étudiants.
    const publicFields = [
      "id", "name", "slug", "tagline", "description", "sector", "logo_url", "cover_image_url",
      "primary_color", "secondary_color", "accent_color", "background_color", "text_color",
      "heading_font", "body_font", "coach_name", "coach_photo_url", "coach_biography",
      "contact_email", "contact_phone", "country", "city", "currency", "ai_assistant_name",
      "template_id", "theme_settings", "typography_settings", "hero_settings", "section_visibility",
      "section_order", "media_settings", "navigation_settings", "secondary_photo_url", "social_links",
    ];
    const safe = {};
    publicFields.forEach((k) => {
      if (academy[k] !== undefined && academy[k] !== null) safe[k] = academy[k];
    });
    const now = Date.now();
    const upcoming = page(eventsRes)
      .filter((e) => e.status !== "terminé" && new Date(e.date).getTime() >= now)
      .sort((a, c) => new Date(a.date) - new Date(c.date))
      .slice(0, 4);
    const media = page(mediaRes);
    return {
      academy: safe,
      courses: page(coursesRes).map((c) => ({
        id: c.id, title: c.title, description: c.description, price_fcfa: c.price_fcfa,
        cover_url: c.cover_url, category: c.category, level: c.level, duration_hours: c.duration_hours,
        modules_count: c.modules_count, rating: c.rating, is_free: c.is_free,
      })),
      events: upcoming.map((e) => ({
        id: e.id, title: e.title, date: e.date, time: e.time, city: e.city,
        location: e.location, poster_url: e.poster_url, capacity: e.capacity, seats_taken: e.seats_taken,
      })),
      books: media.filter((m) => m.type === "livre" || m.type === "livre_audio").slice(0, 6),
      podcasts: media.filter((m) => m.type === "podcast").slice(0, 6),
      paths: page(pathsRes).map((p) => ({ ...p, duration: p.duration_label, steps: p.steps_count })),
    };
  });
// Garde-fou multi-académies, exécuté côté serveur uniquement.
//
// LIMITE TECHNIQUE CONNUE : une règle RLS de la plateforme ne peut pas interroger
// une autre entité (elle ne connaît que user.id / user.email / user.role et les
// champs de l'enregistrement). Elle ne peut donc pas exprimer « membre de
// l'académie X avec le rôle R ». L'isolation par académie est par conséquent
// appliquée ici, côté serveur, avec un client à privilèges (service role) :
// l'académie est toujours résolue côté serveur, jamais acceptée du navigateur.
// Les règles RLS restent une seconde barrière (accès direct SDK fermé).

export const DEFAULT_ACADEMY_SLUG = "simon-academy";

// Rôles métier d'une académie. Le rôle natif "admin" de la plateforme
// (propriétaire du SaaS) est distinct : il est porté par user.role.
export const ACADEMY_ROLES = [
  "SUPER_ADMIN",
  "ACADEMY_OWNER",
  "ACADEMY_MANAGER",
  "TRAINER",
  "SECRETARY",
  "ACCOUNTANT",
  "MARKETING_MANAGER",
  "EVENT_MANAGER",
  "CHECKIN_AGENT",
  "STUDENT",
];

export const ROLE_PERMISSIONS = {
  SUPER_ADMIN: ["*"],
  ACADEMY_OWNER: [
    "academy.manage",
    "academy.branding",
    "courses.manage",
    "students.manage",
    "students.read",
    "events.manage",
    "tickets.manage",
    "checkin",
    "finance.read",
    "finance.manage",
    "crm.manage",
    "library.manage",
    "collaborators.manage",
    "ai.use",
    "agents.run",
    "analytics.read",
  ],
  ACADEMY_MANAGER: [
    "courses.manage",
    "students.manage",
    "students.read",
    "events.manage",
    "tickets.manage",
    "crm.manage",
    "library.manage",
    "collaborators.manage",
    "analytics.read",
  ],
  TRAINER: ["courses.manage", "students.read", "analytics.read"],
  SECRETARY: ["students.manage", "students.read", "crm.manage", "appointments.manage", "enrollments.manage"],
  ACCOUNTANT: ["finance.read", "finance.manage", "invoices.manage"],
  MARKETING_MANAGER: ["crm.manage", "marketing.manage", "content.manage"],
  EVENT_MANAGER: ["events.manage", "tickets.manage", "checkin"],
  CHECKIN_AGENT: ["checkin"],
  STUDENT: ["self"],
};

// Modules activables par abonnement. Le contrôle est fait côté serveur.
export const MODULES = [
  "formations",
  "bibliotheque",
  "mentor",
  "agents",
  "conferences",
  "billetterie",
  "lives",
  "crm",
  "finance",
  "collaborateurs",
  "campus",
  "certificats",
  "analytique",
  "marque_blanche",
  "domaine_personnalise",
];

// Champs de marque publics (exposables au visiteur). Tout le reste — quotas,
// abonnement, essai, stockage — reste privé et n'est jamais renvoyé au public.
export const PUBLIC_ACADEMY_FIELDS = [
  "id",
  "name",
  "slug",
  "legal_name",
  "tagline",
  "description",
  "logo_url",
  "favicon_url",
  "cover_image_url",
  "primary_color",
  "secondary_color",
  "accent_color",
  "background_color",
  "text_color",
  "heading_font",
  "body_font",
  "coach_name",
  "coach_photo_url",
  "coach_biography",
  "contact_email",
  "contact_phone",
  "country",
  "city",
  "timezone",
  "currency",
  "default_language",
  "ai_assistant_name",
  "ai_assistant_avatar",
];

const page = (res) => (Array.isArray(res) ? res : res?.items ?? []);

export function publicAcademy(academy) {
  if (!academy) return null;
  const out = {};
  PUBLIC_ACADEMY_FIELDS.forEach((key) => {
    if (academy[key] !== undefined && academy[key] !== null) out[key] = academy[key];
  });
  return out;
}

export async function getDefaultAcademy(service) {
  const rows = page(await service.entities.Academy.filter({ slug: DEFAULT_ACADEMY_SLUG }, { limit: 1 }));
  const academy = rows[0];
  if (!academy) throw new Error("Académie par défaut introuvable");
  return academy;
}

// Résolution publique par slug : seules les académies "active" sont exposées.
// Une académie de démonstration (status "demo") n'est jamais résolvable publiquement.
export async function getPublicAcademyBySlug(service, slug) {
  const clean = String(slug ?? "").trim().toLowerCase();
  if (!/^[a-z0-9-]{2,60}$/.test(clean)) return null;
  const rows = page(await service.entities.Academy.filter({ slug: clean }, { limit: 1 }));
  const academy = rows[0];
  if (!academy || academy.status !== "active") return null;
  return academy;
}

export function moduleEnabled(academy, key) {
  if (!academy) return false;
  if (!Array.isArray(academy.enabled_features)) return true;
  return academy.enabled_features.includes(key);
}

export function assertModule(academy, key) {
  if (!moduleEnabled(academy, key)) {
    throw Object.assign(new Error("Module non activé pour cette académie"), { status: 403, code: "MODULE_DISABLED" });
  }
}

export function isPlatformAdmin(user) {
  return user?.role === "admin";
}

export function permissionsFor(membership) {
  if (!membership) return [];
  const base = ROLE_PERMISSIONS[membership.academy_role] ?? [];
  const extra = Array.isArray(membership.permissions) ? membership.permissions : [];
  return Array.from(new Set([...base, ...extra]));
}

export function hasPermission(permissions, permission) {
  if (!permission) return true;
  return permissions.includes("*") || permissions.includes(permission);
}

// L'appartenance est vérifiée par user_id OU par user_email (les profils
// étudiants migrés n'ont pas toujours l'identifiant du compte).
export async function getMembership(service, user, academyId) {
  if (!user || !academyId) return null;
  const rows = page(
    await service.entities.AcademyMembership.filter(
      { academy_id: academyId, status: "actif" },
      { limit: 50 }
    )
  );
  return (
    rows.find((m) => m.user_id && m.user_id === user.id) ??
    rows.find((m) => m.user_email && m.user_email === user.email) ??
    null
  );
}

// Contrôle d'accès principal. L'académie est toujours fournie par le serveur.
export async function requireAcademyMember(service, user, academy, { roles, permission, module } = {}) {
  if (!user) throw Object.assign(new Error("Unauthorized"), { status: 401, code: "UNAUTHORIZED" });
  if (!academy) throw Object.assign(new Error("Académie introuvable"), { status: 404, code: "ACADEMY_NOT_FOUND" });

  if (module) assertModule(academy, module);

  if (isPlatformAdmin(user)) {
    return { academy, membership: null, role: "SUPER_ADMIN", permissions: ["*"] };
  }

  const membership = await getMembership(service, user, academy.id);
  if (!membership) {
    throw Object.assign(new Error("Accès refusé pour cette académie"), { status: 403, code: "NOT_A_MEMBER" });
  }
  if (roles && !roles.includes(membership.academy_role)) {
    throw Object.assign(new Error("Rôle insuffisant pour cette action"), { status: 403, code: "ROLE_FORBIDDEN" });
  }
  const permissions = permissionsFor(membership);
  if (permission && !hasPermission(permissions, permission)) {
    throw Object.assign(new Error("Permission insuffisante"), { status: 403, code: "PERMISSION_DENIED" });
  }
  return { academy, membership, role: membership.academy_role, permissions };
}

export function requirePlatformAdmin(user) {
  if (!isPlatformAdmin(user)) {
    throw Object.assign(new Error("Réservé au propriétaire de la plateforme"), { status: 403, code: "PLATFORM_ADMIN_ONLY" });
  }
}

// Vérifie qu'une ressource appartient bien à l'académie attendue.
export function assertSameAcademy(record, academyId, label = "Ressource") {
  if (!record || record.academy_id !== academyId) {
    throw Object.assign(new Error(`${label} introuvable dans cette académie`), { status: 404, code: "CROSS_ACADEMY" });
  }
}
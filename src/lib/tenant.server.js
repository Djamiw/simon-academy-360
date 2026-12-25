// Garde-fou multi-académies, exécuté côté serveur uniquement.
//
// LIMITE TECHNIQUE CONNUE : une règle RLS de la plateforme ne peut pas interroger
// une autre entité (elle ne connaît que user.id / user.email / user.role et les
// champs de l'enregistrement). Elle ne peut donc pas exprimer « membre de
// l'académie X avec le rôle R ». L'isolation par académie est par conséquent
// appliquée ici, côté serveur, avec un client à privilèges (service role) :
// l'académie est toujours résolue côté serveur, jamais acceptée du navigateur.
// Les règles RLS restent une seconde barrière (accès direct SDK fermé).

import { getSettings } from "@/lib/platform.server";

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
  "vitrine",
  "formations",
  "campus",
  "diagnostic",
  "parcours",
  "mentor",
  "agents",
  "bibliotheque",
  "podcasts",
  "livres",
  "conferences",
  "billetterie",
  "lives",
  "coaching",
  "agenda",
  "crm",
  "finance",
  "collaborateurs",
  "certificats",
  "communaute",
  "analytique",
  "marque_blanche",
  "domaine_personnalise",
];

// Catalogue des modules proposés lors de la création d'une académie.
// `requires` : modules dont l'activation est nécessaire (dépendance technique).
export const MODULE_CATALOG = [
  { key: "vitrine", label: "Site vitrine", description: "Page publique de présentation de l'académie." },
  { key: "formations", label: "Formations en ligne", description: "Catalogue, modules et leçons en ligne." },
  { key: "campus", label: "Académie physique", description: "Sessions présentielles et lieux de formation." },
  { key: "diagnostic", label: "Diagnostic pédagogique", description: "Questionnaire d'orientation et recommandations." },
  { key: "parcours", label: "Apprentissage personnalisé", description: "Parcours guidés adaptés au profil de l'étudiant." },
  { key: "mentor", label: "Mentor IA", description: "Assistant pédagogique personnel pour chaque étudiant." },
  { key: "agents", label: "Collaborateurs IA", description: "Agents de direction travaillant sur les données de l'académie." },
  { key: "bibliotheque", label: "Bibliothèque", description: "Ressources, replays et documents." },
  { key: "podcasts", label: "Podcasts", description: "Épisodes audio de l'académie." },
  { key: "livres", label: "Livres numériques", description: "Ouvrages et extraits téléchargeables." },
  { key: "conferences", label: "Conférences", description: "Événements, masterclass et ateliers." },
  { key: "billetterie", label: "Billetterie", description: "Billets, réservations et contrôle d'accès.", requires: ["conferences"] },
  { key: "lives", label: "Lives", description: "Sessions en direct et replays." },
  { key: "coaching", label: "Coaching individuel", description: "Accompagnement individuel et rendez-vous." },
  { key: "agenda", label: "Agenda", description: "Planning des rendez-vous et échéances." },
  { key: "crm", label: "CRM", description: "Prospects, opportunités et suivi commercial." },
  { key: "finance", label: "Gestion financière", description: "Factures, dépenses et suivi des encaissements." },
  { key: "collaborateurs", label: "Gestion des équipes", description: "Comptes collaborateurs, rôles et permissions." },
  { key: "certificats", label: "Certificats", description: "Attestations de fin de formation." },
  { key: "communaute", label: "Communauté", description: "Espace d'échange entre membres." },
  { key: "analytique", label: "Rapports et statistiques", description: "Tableaux de bord et analyses de l'académie." },
  { key: "marque_blanche", label: "Marque blanche avancée", description: "Identité et domaine entièrement personnalisés." },
  { key: "domaine_personnalise", label: "Domaine personnalisé", description: "Adresse web propre à l'académie." },
];

// Statuts d'une académie cliente.
export const ACADEMY_STATUSES = [
  "brouillon",
  "configuration",
  "essai",
  "active",
  "demo",
  "retard",
  "suspendue",
  "archivée",
];

// Catalogue des agents IA proposés à la création d'une académie (modèles).
export const AGENT_CATALOG = [
  { key: "direction", name: "Directeur de croissance", mission: "Analyser la performance de l'académie et proposer des décisions concrètes.", icon: "TrendingUp", capabilities: ["Analyse des revenus", "Priorisation", "Plan d'action"] },
  { key: "pedagogie", name: "Responsable pédagogique", mission: "Suivre la progression des étudiants et améliorer les formations.", icon: "GraduationCap", capabilities: ["Suivi des complétions", "Recommandations", "Qualité des contenus"] },
  { key: "marketing", name: "Responsable marketing", mission: "Préparer des campagnes et contenus pour attirer de nouveaux étudiants.", icon: "Megaphone", capabilities: ["Plans de campagne", "Messages", "Segments"] },
  { key: "commercial", name: "Responsable commercial", mission: "Qualifier les prospects et préparer les relances.", icon: "Handshake", capabilities: ["Qualification", "Relances", "Conversion"] },
  { key: "finance", name: "Contrôleur de gestion", mission: "Suivre factures, dépenses et encaissements de l'académie.", icon: "Wallet", capabilities: ["Impayés", "Dépenses", "Marge"] },
  { key: "communaute", name: "Animateur de communauté", mission: "Proposer des rituels et animations pour la communauté d'étudiants.", icon: "Users", capabilities: ["Rituels", "Événements", "Fidélisation"] },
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
  // Personnalisation de la vitrine (modèle Prestige).
  "template_id",
  "theme_settings",
  "typography_settings",
  "hero_settings",
  "section_visibility",
  "section_order",
  "media_settings",
  "navigation_settings",
  "secondary_photo_url",
  "social_links",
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

// Académie active d'un membre du personnel : celle de son adhésion (rôle non
// étudiant), sinon l'académie par défaut pour le propriétaire de la plateforme.
// L'académie n'est jamais choisie par le navigateur.
const STAFF_PRIORITY = [
  "ACADEMY_OWNER",
  "ACADEMY_MANAGER",
  "TRAINER",
  "EVENT_MANAGER",
  "MARKETING_MANAGER",
  "SECRETARY",
  "ACCOUNTANT",
  "CHECKIN_AGENT",
];

export async function resolveCoachAcademy(service, user) {
  if (!user) throw Object.assign(new Error("Unauthorized"), { status: 401, code: "UNAUTHORIZED" });
  const rows = page(
    await service.entities.AcademyMembership.filter({ status: "actif" }, { limit: 200 })
  );
  const mine = rows.filter(
    (m) =>
      (m.user_id && m.user_id === user.id) ||
      (m.user_email && String(m.user_email).toLowerCase() === String(user.email ?? "").toLowerCase())
  );
  const staff = mine
    .filter((m) => m.academy_role !== "STUDENT" && STAFF_PRIORITY.includes(m.academy_role))
    .sort((a, b) => STAFF_PRIORITY.indexOf(a.academy_role) - STAFF_PRIORITY.indexOf(b.academy_role));
  if (staff[0]) {
    const academy = await service.entities.Academy.get(staff[0].academy_id).catch(() => null);
    if (academy) return academy;
  }
  if (isPlatformAdmin(user)) return getDefaultAcademy(service);
  throw Object.assign(new Error("Espace réservé aux responsables et formateurs d'académie"), {
    status: 403,
    code: "NOT_A_COACH",
  });
}

export function requirePlatformAdmin(user) {
  if (!isPlatformAdmin(user)) {
    throw Object.assign(new Error("Réservé au propriétaire de la plateforme"), { status: 403, code: "PLATFORM_ADMIN_ONLY" });
  }
}

// Accès super administrateur (espace MentorIA). Deux barrières cumulées :
// 1) le rôle plateforme natif "admin" (jamais attribuable depuis l'application) ;
// 2) l'e-mail propriétaire enregistré dans les paramètres de la plateforme.
// Le rôle ACADEMY_OWNER d'une académie ne donne jamais cet accès.
// Tant que l'e-mail propriétaire n'est pas configuré, la procédure
// d'initialisation (claim) est la seule voie : elle enregistre l'e-mail du
// premier admin plateforme, une seule fois, et journalise l'opération.
export async function requirePlatformOwner(service, user) {
  if (!user) throw Object.assign(new Error("Unauthorized"), { status: 401, code: "UNAUTHORIZED" });
  requirePlatformAdmin(user);
  const settings = await getSettings(service);
  const ownerEmail = String(settings?.owner_email ?? "").trim().toLowerCase();
  if (!ownerEmail) {
    return { settings, ownerEmail: "", needsClaim: true };
  }
  if (ownerEmail !== String(user.email ?? "").trim().toLowerCase()) {
    throw Object.assign(new Error("Réservé au propriétaire de la plateforme"), { status: 403, code: "OWNER_ONLY" });
  }
  return { settings, ownerEmail, needsClaim: false };
}

// Vérifie qu'une ressource appartient bien à l'académie attendue.
export function assertSameAcademy(record, academyId, label = "Ressource") {
  if (!record || record.academy_id !== academyId) {
    throw Object.assign(new Error(`${label} introuvable dans cette académie`), { status: 404, code: "CROSS_ACADEMY" });
  }
}
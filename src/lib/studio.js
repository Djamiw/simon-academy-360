import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { studioContext } from "@/lib/studioContext.server";
import {
  isPlatformAdmin,
  permissionsFor,
  resolveCoachAcademy,
} from "@/lib/tenant.server";

const page = (res) => (Array.isArray(res) ? res : res?.items ?? []);
const scoped = (academyId, query = {}) => ({ ...query, academy_id: academyId });
const nowIso = () => new Date().toISOString();
const monthKey = (iso) => (iso ? String(iso).slice(0, 7) : "");

const ROLE_LABELS = {
  SUPER_ADMIN: "Super administrateur",
  ACADEMY_OWNER: "Responsable d'académie",
  ACADEMY_MANAGER: "Directeur pédagogique",
  TRAINER: "Formateur",
  SECRETARY: "Secrétariat",
  ACCOUNTANT: "Comptabilité",
  MARKETING_MANAGER: "Marketing",
  EVENT_MANAGER: "Événements",
  CHECKIN_AGENT: "Contrôle d'accès",
  STUDENT: "Étudiant",
};

// Le contexte du studio (académie + permissions) vit dans studioContext.server.js.

// Champs modifiables d'une formation (liste blanche typée).
const COURSE_FIELDS = {
  title: "string",
  subtitle: "string",
  description: "string",
  long_description: "string",
  category: "string",
  level: "string",
  language: "string",
  audience: "string",
  trainer: "string",
  instructor: "string",
  estimated_duration: "string",
  pace: "string",
  materials: "string",
  cover_url: "string",
  video_url: "string",
  format: "string",
  start_date: "string",
  end_date: "string",
  location: "string",
  schedule: "string",
  currency: "string",
  promo_start: "string",
  promo_end: "string",
  certificate_title: "string",
  certificate_conditions: "string",
  progression_mode: "string",
  capacity: "number",
  access_days: "number",
  price_fcfa: "number",
  promo_price_fcfa: "number",
  duration_hours: "number",
  unlimited_access: "boolean",
  included_in_subscription: "boolean",
  certificate_enabled: "boolean",
  is_free: "boolean",
  is_masterclass: "boolean",
  is_short: "boolean",
  is_new: "boolean",
  objectives: "strings",
  skills: "strings",
  prerequisites: "strings",
  outcomes: "strings",
};

const COURSE_FORMATS = ["en_ligne", "presentiel", "hybride", "direct", "autonome"];
const PROGRESSION_MODES = ["libre", "sequentielle"];
const COURSE_STATUSES = ["brouillon", "publiée", "archivée"];

function pickFields(patch, spec) {
  const out = {};
  Object.entries(spec).forEach(([key, type]) => {
    if (!(key in patch)) return;
    const value = patch[key];
    if (type === "string") out[key] = value == null ? "" : String(value).slice(0, 20000);
    else if (type === "number") {
      const n = Number(value);
      out[key] = Number.isFinite(n) ? n : 0;
    } else if (type === "boolean") out[key] = Boolean(value);
    else if (type === "strings")
      out[key] = Array.isArray(value)
        ? value.map((v) => String(v).trim()).filter(Boolean).slice(0, 40)
        : [];
  });
  return out;
}

const slugify = (value) =>
  String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "formation";

async function uniqueSlug(service, academyId, title, ignoreId) {
  const base = slugify(title);
  const rows = page(
    await service.entities.Course.filter(scoped(academyId), { limit: 300 })
  ).filter((c) => c.id !== ignoreId);
  const taken = new Set(rows.map((c) => c.slug));
  if (!taken.has(base)) return base;
  let n = 2;
  while (taken.has(`${base}-${n}`)) n += 1;
  return `${base}-${n}`;
}

// Une formation d'une autre académie est toujours « introuvable » ici.
async function loadOwnedCourse(service, academyId, courseId) {
  const course = await service.entities.Course.get(courseId).catch(() => null);
  if (!course || course.academy_id !== academyId) {
    throw Object.assign(new Error("Formation introuvable"), { status: 404, code: "CROSS_ACADEMY" });
  }
  return course;
}

function missingForPublication(course, modules, lessons) {
  const missing = [];
  if (!String(course.title ?? "").trim()) missing.push("Titre");
  if (!String(course.description ?? "").trim()) missing.push("Description courte");
  if (!String(course.cover_url ?? "").trim()) missing.push("Image de couverture");
  if (!String(course.category ?? "").trim()) missing.push("Catégorie");
  if (!COURSE_FORMATS.includes(course.format)) missing.push("Modalité");
  if (!modules.filter((m) => !m.archived).length) missing.push("Au moins un module");
  if (!lessons.filter((l) => !l.archived).length) missing.push("Au moins une leçon");
  if (!course.is_free && !(Number(course.price_fcfa) > 0)) missing.push("Prix de la formation");
  if (["presentiel", "hybride", "direct"].includes(course.format) && !course.start_date)
    missing.push("Date de début");
  if (["presentiel", "hybride"].includes(course.format) && !course.location)
    missing.push("Lieu de la formation");
  return missing;
}

// ── Espace courant ───────────────────────────────────────────────────────────

export const getMyWorkspace = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const service = context.getBase44().asServiceRole;
    const user = context.user;
    const rows = page(
      await service.entities.AcademyMembership.filter({ status: "actif" }, { limit: 200 })
    );
    const mine = rows.find(
      (m) =>
        (m.user_id && m.user_id === user.id) ||
        (m.user_email && String(m.user_email).toLowerCase() === String(user.email ?? "").toLowerCase())
    );
    let academy = null;
    try {
      academy = await resolveCoachAcademy(service, user);
    } catch {
      academy = null;
    }
    const isCoach = Boolean(academy);
    const role = isPlatformAdmin(user) ? "SUPER_ADMIN" : mine?.academy_role ?? "STUDENT";
    const permissions = isPlatformAdmin(user) ? ["*"] : permissionsFor(mine);
    return {
      isCoach,
      role,
      roleLabel: ROLE_LABELS[role] ?? "Membre",
      canManageCourses: isCoach && (permissions.includes("*") || permissions.includes("courses.manage")),
      academy: academy
        ? {
            name: academy.name,
            slug: academy.slug,
            logo_url: academy.logo_url ?? "",
            primary_color: academy.primary_color ?? "",
            accent_color: academy.accent_color ?? "",
            currency: academy.currency ?? "FCFA",
          }
        : null,
    };
  });

// ── Vue d'ensemble ───────────────────────────────────────────────────────────

export const getStudioOverview = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { service, academy } = await studioContext(context);
    const id = academy.id;
    const [coursesRes, enrollmentsRes, certificatesRes, paymentsRes] = await Promise.all([
      service.entities.Course.filter(scoped(id), { sort: "-updated_date", limit: 100 }),
      service.entities.Enrollment.filter(scoped(id), { sort: "-updated_date", limit: 500 }),
      service.entities.Certificate.filter(scoped(id), { limit: 500 }),
      service.entities.Payment.filter(scoped(id, { kind: "formation" }), { limit: 200 }),
    ]);
    const courses = page(coursesRes);
    const enrollments = page(enrollmentsRes);
    const certificates = page(certificatesRes);
    const payments = page(paymentsRes);

    const active = courses.filter((c) => c.status !== "archivée");
    const published = active.filter((c) => c.status === "publiée" || c.published === true);
    const drafts = active.filter((c) => (c.status ?? "brouillon") === "brouillon" && !c.published);

    const now = new Date();
    const thisMonth = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
    const months = [];
    for (let i = 7; i >= 0; i -= 1) {
      const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
      months.push(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`);
    }
    const series = months.map((m) => ({
      mois: new Date(`${m}-01T00:00:00Z`).toLocaleDateString("fr-FR", { month: "short", timeZone: "UTC" }),
      inscriptions: enrollments.filter((e) => monthKey(e.started_date || e.created_date) === m).length,
    }));

    const avgProgress = enrollments.length
      ? Math.round(enrollments.reduce((s, e) => s + (e.progress_percent ?? 0), 0) / enrollments.length)
      : 0;
    const completed = enrollments.filter((e) => e.status === "terminé" || (e.progress_percent ?? 0) >= 100);

    const topCourses = active
      .map((c) => {
        const items = enrollments.filter((e) => e.course_id === c.id);
        return {
          id: c.id,
          title: c.title,
          cover_url: c.cover_url ?? "",
          status: c.status ?? "brouillon",
          students: items.length,
          avgProgress: items.length
            ? Math.round(items.reduce((s, e) => s + (e.progress_percent ?? 0), 0) / items.length)
            : 0,
        };
      })
      .sort((a, b) => b.students - a.students)
      .slice(0, 5);

    const cutoff = Date.now() - 14 * 24 * 3600 * 1000;
    const attention = enrollments
      .filter((e) => e.status !== "terminé" && (e.progress_percent ?? 0) < 100)
      .map((e) => ({
        id: e.id,
        name: e.student_name || e.user_email,
        course: e.course_title || "Formation",
        progress: e.progress_percent ?? 0,
        lastActivity: e.updated_date ?? e.created_date,
        inactive: new Date(e.updated_date ?? e.created_date ?? 0).getTime() < cutoff,
      }))
      .sort((a, b) => Number(b.inactive) - Number(a.inactive) || a.progress - b.progress)
      .slice(0, 6);

    // Revenus pédagogiques : uniquement des paiements réels et non simulés.
    const verified = payments.filter((p) => p.status === "payé" && p.simulated !== true);
    const revenue = verified.length
      ? {
          total: verified.reduce((s, p) => s + (p.amount_fcfa ?? 0), 0),
          month: verified
            .filter((p) => monthKey(p.date || p.created_date) === thisMonth)
            .reduce((s, p) => s + (p.amount_fcfa ?? 0), 0),
          count: verified.length,
        }
      : null;

    return {
      academyName: academy.name,
      currency: academy.currency ?? "FCFA",
      stats: {
        courses_total: active.length,
        published: published.length,
        drafts: drafts.length,
        learners: new Set(enrollments.map((e) => e.user_email).filter(Boolean)).size,
        enrollments: enrollments.length,
        avg_progress: avgProgress,
        completion_rate: enrollments.length ? Math.round((completed.length / enrollments.length) * 100) : 0,
        certificates: certificates.length,
        attention: enrollments.filter(
          (e) => e.status !== "terminé" && new Date(e.updated_date ?? e.created_date ?? 0).getTime() < cutoff
        ).length,
      },
      series,
      topCourses,
      attention,
      revenue,
    };
  });

// ── Formations ───────────────────────────────────────────────────────────────

export const listStudioCourses = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { service, academy } = await studioContext(context);
    const id = academy.id;
    const [coursesRes, modulesRes, lessonsRes, enrollmentsRes] = await Promise.all([
      service.entities.Course.filter(scoped(id), { sort: "-updated_date", limit: 100 }),
      service.entities.Module.filter(scoped(id), { limit: 400 }),
      service.entities.Lesson.filter(scoped(id), { limit: 600 }),
      service.entities.Enrollment.filter(scoped(id), { limit: 500 }),
    ]);
    const modules = page(modulesRes);
    const lessons = page(lessonsRes);
    const enrollments = page(enrollmentsRes);
    const courses = page(coursesRes)
      .map((c) => {
        const items = enrollments.filter((e) => e.course_id === c.id);
        return {
          ...c,
          modules_count: modules.filter((m) => m.course_id === c.id && !m.archived).length,
          lessons_count: lessons.filter((l) => l.course_id === c.id && !l.archived).length,
          enrollments_count: items.length,
          avg_progress: items.length
            ? Math.round(items.reduce((s, e) => s + (e.progress_percent ?? 0), 0) / items.length)
            : 0,
        };
      })
      .sort((a, b) => String(b.updated_date ?? "").localeCompare(String(a.updated_date ?? "")));
    return { courses, currency: academy.currency ?? "FCFA" };
  });

export const getStudioCourse = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ courseId: z.string().min(1).max(80) }))
  .handler(async ({ data, context }) => {
    const { service, academy } = await studioContext(context);
    const id = academy.id;
    const course = await loadOwnedCourse(service, id, data.courseId);
    const [modulesRes, lessonsRes, resourcesRes, enrollmentsRes] = await Promise.all([
      service.entities.Module.filter(scoped(id, { course_id: course.id }), { sort: "position", limit: 100 }),
      service.entities.Lesson.filter(scoped(id, { course_id: course.id }), { sort: "position", limit: 300 }),
      service.entities.StudioResource.filter(scoped(id), { sort: "-created_date", limit: 200 }),
      service.entities.Enrollment.filter(scoped(id, { course_id: course.id }), { limit: 500 }),
    ]);
    const enrollments = page(enrollmentsRes);
    return {
      course,
      modules: page(modulesRes),
      lessons: page(lessonsRes),
      resources: page(resourcesRes),
      currency: academy.currency ?? "FCFA",
      stats: {
        enrollments: enrollments.length,
        avg_progress: enrollments.length
          ? Math.round(enrollments.reduce((s, e) => s + (e.progress_percent ?? 0), 0) / enrollments.length)
          : 0,
        completed: enrollments.filter((e) => e.status === "terminé").length,
      },
    };
  });

export const saveStudioCourse = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().max(80).optional(),
      patch: z.object({}).passthrough(),
    })
  )
  .handler(async ({ data, context }) => {
    const { service, academy } = await studioContext(context);
    const id = academy.id;
    const patch = pickFields(data.patch, COURSE_FIELDS);

    if (patch.format && !COURSE_FORMATS.includes(patch.format)) delete patch.format;
    if (patch.progression_mode && !PROGRESSION_MODES.includes(patch.progression_mode))
      delete patch.progression_mode;
    if (patch.is_free === true) patch.price_fcfa = 0;
    if (patch.is_free === false && Number(patch.price_fcfa) > 0) patch.is_free = false;
    patch.studio_updated_at = nowIso();

    if (data.id) {
      const course = await loadOwnedCourse(service, id, data.id);
      if (patch.title && patch.title !== course.title && !course.published) {
        patch.slug = await uniqueSlug(service, id, patch.title, course.id);
      }
      const updated = await service.entities.Course.update(course.id, patch);
      return { course: updated, created: false };
    }

    if (!patch.title || !String(patch.title).trim()) {
      throw Object.assign(new Error("Le titre de la formation est obligatoire"), { status: 400 });
    }
    const slug = await uniqueSlug(service, id, patch.title);
    const created = await service.entities.Course.create({
      academy_id: id,
      currency: academy.currency ?? "FCFA",
      format: "en_ligne",
      progression_mode: "libre",
      is_free: true,
      certificate_enabled: true,
      status: "brouillon",
      published: false,
      modules_count: 0,
      students_count: 0,
      ...patch,
      slug,
      instructor: patch.trainer || context.user.full_name || "",
    });
    return { course: created, created: true };
  });

export const duplicateStudioCourse = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ courseId: z.string().min(1).max(80) }))
  .handler(async ({ data, context }) => {
    const { service, academy } = await studioContext(context);
    const id = academy.id;
    const course = await loadOwnedCourse(service, id, data.courseId);
    const [modulesRes, lessonsRes] = await Promise.all([
      service.entities.Module.filter(scoped(id, { course_id: course.id }), { sort: "position", limit: 100 }),
      service.entities.Lesson.filter(scoped(id, { course_id: course.id }), { sort: "position", limit: 300 }),
    ]);
    const copy = { ...course };
    ["id", "created_date", "updated_date", "created_by_id", "slug", "published"].forEach((k) => delete copy[k]);
    const created = await service.entities.Course.create({
      ...copy,
      title: `${course.title} (copie)`,
      slug: await uniqueSlug(service, id, `${course.title} copie`),
      status: "brouillon",
      published: false,
      students_count: 0,
      studio_updated_at: nowIso(),
    });
    const moduleMap = {};
    for (const m of page(modulesRes)) {
      const newModule = await service.entities.Module.create({
        academy_id: id,
        course_id: created.id,
        title: m.title,
        description: m.description ?? "",
        position: m.position ?? 0,
        duration_min: m.duration_min ?? 0,
        archived: false,
      });
      moduleMap[m.id] = newModule.id;
    }
    const lessonCopies = page(lessonsRes).map((l) => {
      const copy2 = { ...l };
      ["id", "created_date", "updated_date", "created_by_id"].forEach((k) => delete copy2[k]);
      return {
        ...copy2,
        academy_id: id,
        course_id: created.id,
        module_id: moduleMap[l.module_id] ?? l.module_id,
      };
    });
    if (lessonCopies.length) await service.entities.Lesson.bulkCreate(lessonCopies);
    return { course: created };
  });

export const setStudioCourseStatus = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      courseId: z.string().min(1).max(80),
      status: z.enum(COURSE_STATUSES),
    })
  )
  .handler(async ({ data, context }) => {
    const { service, academy } = await studioContext(context);
    const id = academy.id;
    const course = await loadOwnedCourse(service, id, data.courseId);
    const [modulesRes, lessonsRes, enrollmentsRes] = await Promise.all([
      service.entities.Module.filter(scoped(id, { course_id: course.id }), { limit: 100 }),
      service.entities.Lesson.filter(scoped(id, { course_id: course.id }), { limit: 300 }),
      service.entities.Enrollment.filter(scoped(id, { course_id: course.id }), { limit: 500 }),
    ]);
    const modules = page(modulesRes);
    const lessons = page(lessonsRes);

    if (data.status === "publiée") {
      const missing = missingForPublication(course, modules, lessons);
      if (missing.length) return { published: false, missing, course };
      const updated = await service.entities.Course.update(course.id, {
        status: "publiée",
        published: true,
        modules_count: modules.filter((m) => !m.archived).length,
        duration_hours: Math.round(
          (lessons.filter((l) => !l.archived).reduce((s, l) => s + (l.duration_min ?? 0), 0) / 60) * 10
        ) / 10,
        students_count: page(enrollmentsRes).length,
        studio_updated_at: nowIso(),
      });
      return { published: true, missing: [], course: updated };
    }
    const updated = await service.entities.Course.update(course.id, {
      status: data.status,
      published: false,
      studio_updated_at: nowIso(),
    });
    return { published: false, missing: [], course: updated };
  });

// ── Programme : modules & leçons ─────────────────────────────────────────────

export const saveStudioModule = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      courseId: z.string().min(1).max(80),
      id: z.string().max(80).optional(),
      title: z.string().min(1).max(160),
      description: z.string().max(2000).optional(),
      archived: z.boolean().optional(),
    })
  )
  .handler(async ({ data, context }) => {
    const { service, academy } = await studioContext(context);
    const id = academy.id;
    await loadOwnedCourse(service, id, data.courseId);
    if (data.id) {
      const existing = await service.entities.Module.get(data.id).catch(() => null);
      if (!existing || existing.academy_id !== id || existing.course_id !== data.courseId)
        throw Object.assign(new Error("Module introuvable"), { status: 404 });
      const patch = { title: data.title, description: data.description ?? existing.description ?? "" };
      if (data.archived !== undefined) patch.archived = data.archived;
      return { module: await service.entities.Module.update(existing.id, patch) };
    }
    const siblings = page(
      await service.entities.Module.filter(scoped(id, { course_id: data.courseId }), { limit: 100 })
    );
    const position = siblings.reduce((m, s) => Math.max(m, s.position ?? 0), 0) + 1;
    const created = await service.entities.Module.create({
      academy_id: id,
      course_id: data.courseId,
      title: data.title,
      description: data.description ?? "",
      position,
      duration_min: 0,
      archived: false,
    });
    return { module: created };
  });

export const deleteStudioModule = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ courseId: z.string().min(1).max(80), moduleId: z.string().min(1).max(80) }))
  .handler(async ({ data, context }) => {
    const { service, academy } = await studioContext(context);
    const id = academy.id;
    await loadOwnedCourse(service, id, data.courseId);
    const module = await service.entities.Module.get(data.moduleId).catch(() => null);
    if (!module || module.academy_id !== id || module.course_id !== data.courseId)
      throw Object.assign(new Error("Module introuvable"), { status: 404 });
    await service.entities.Lesson.deleteMany(
      scoped(id, { course_id: data.courseId, module_id: data.moduleId })
    );
    await service.entities.Module.delete(data.moduleId);
    return { ok: true };
  });

export const reorderStudioModules = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      courseId: z.string().min(1).max(80),
      ids: z.array(z.string().max(80)).max(100),
    })
  )
  .handler(async ({ data, context }) => {
    const { service, academy } = await studioContext(context);
    const id = academy.id;
    await loadOwnedCourse(service, id, data.courseId);
    const modules = page(
      await service.entities.Module.filter(scoped(id, { course_id: data.courseId }), { limit: 100 })
    );
    const own = new Set(modules.map((m) => m.id));
    const updates = data.ids
      .filter((mid) => own.has(mid))
      .map((mid, index) => ({ id: mid, position: index + 1 }));
    if (updates.length) await service.entities.Module.bulkUpdate(updates);
    return { ok: true };
  });

const LESSON_FIELDS = {
  title: "string",
  description: "string",
  lesson_type: "string",
  duration_min: "number",
  video_url: "string",
  embed_url: "string",
  audio_url: "string",
  file_url: "string",
  image_url: "string",
  slide_url: "string",
  live_at: "string",
  content: "string",
  instructions: "string",
  objectives: "strings",
  resources: "strings",
  resource_ids: "strings",
  is_free_preview: "boolean",
  archived: "boolean",
};

const LESSON_TYPES = [
  "video",
  "youtube",
  "vimeo",
  "audio",
  "podcast",
  "texte",
  "pdf",
  "presentation",
  "image",
  "ressource",
  "exercice",
  "quiz",
  "etude_cas",
  "live",
];

export const saveStudioLesson = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      courseId: z.string().min(1).max(80),
      id: z.string().max(80).optional(),
      moduleId: z.string().max(80).optional(),
      patch: z.object({}).passthrough(),
    })
  )
  .handler(async ({ data, context }) => {
    const { service, academy } = await studioContext(context);
    const id = academy.id;
    await loadOwnedCourse(service, id, data.courseId);
    const patch = pickFields(data.patch, LESSON_FIELDS);
    if (patch.lesson_type && !LESSON_TYPES.includes(patch.lesson_type)) delete patch.lesson_type;
    if ("quiz" in data.patch) patch.quiz = data.patch.quiz ?? {};

    if (data.id) {
      const existing = await service.entities.Lesson.get(data.id).catch(() => null);
      if (!existing || existing.academy_id !== id || existing.course_id !== data.courseId)
        throw Object.assign(new Error("Leçon introuvable"), { status: 404 });
      if (data.moduleId) {
        const module = await service.entities.Module.get(data.moduleId).catch(() => null);
        if (!module || module.academy_id !== id || module.course_id !== data.courseId)
          throw Object.assign(new Error("Module introuvable"), { status: 404 });
        patch.module_id = data.moduleId;
      }
      const updated = await service.entities.Lesson.update(existing.id, patch);
      return { lesson: updated };
    }

    if (!patch.title || !String(patch.title).trim())
      throw Object.assign(new Error("Le titre de la leçon est obligatoire"), { status: 400 });
    const modules = page(
      await service.entities.Module.filter(scoped(id, { course_id: data.courseId }), {
        sort: "position",
        limit: 100,
      })
    );
    const moduleId = data.moduleId || modules[0]?.id;
    if (!moduleId) throw Object.assign(new Error("Créez d'abord un module"), { status: 400 });
    const siblings = page(
      await service.entities.Lesson.filter(scoped(id, { course_id: data.courseId }), { limit: 300 })
    );
    const position = siblings.reduce((m, s) => Math.max(m, s.position ?? 0), 0) + 1;
    const created = await service.entities.Lesson.create({
      academy_id: id,
      course_id: data.courseId,
      module_id: moduleId,
      position,
      lesson_type: "texte",
      ...patch,
      title: patch.title,
    });
    return { lesson: created };
  });

export const duplicateStudioLesson = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ courseId: z.string().min(1).max(80), lessonId: z.string().min(1).max(80) }))
  .handler(async ({ data, context }) => {
    const { service, academy } = await studioContext(context);
    const id = academy.id;
    await loadOwnedCourse(service, id, data.courseId);
    const lesson = await service.entities.Lesson.get(data.lessonId).catch(() => null);
    if (!lesson || lesson.academy_id !== id || lesson.course_id !== data.courseId)
      throw Object.assign(new Error("Leçon introuvable"), { status: 404 });
    const siblings = page(
      await service.entities.Lesson.filter(scoped(id, { course_id: data.courseId }), { limit: 300 })
    );
    const position = siblings.reduce((m, s) => Math.max(m, s.position ?? 0), 0) + 1;
    const copy = { ...lesson };
    ["id", "created_date", "updated_date", "created_by_id"].forEach((k) => delete copy[k]);
    const created = await service.entities.Lesson.create({
      ...copy,
      academy_id: id,
      course_id: data.courseId,
      position,
      title: `${lesson.title} (copie)`,
    });
    return { lesson: created };
  });

export const deleteStudioLesson = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ courseId: z.string().min(1).max(80), lessonId: z.string().min(1).max(80) }))
  .handler(async ({ data, context }) => {
    const { service, academy } = await studioContext(context);
    const id = academy.id;
    await loadOwnedCourse(service, id, data.courseId);
    const lesson = await service.entities.Lesson.get(data.lessonId).catch(() => null);
    if (!lesson || lesson.academy_id !== id || lesson.course_id !== data.courseId)
      throw Object.assign(new Error("Leçon introuvable"), { status: 404 });
    await service.entities.Lesson.delete(data.lessonId);
    return { ok: true };
  });

// Réorganisation : ne touche jamais LessonProgress (seuls module_id et position changent).
export const reorderStudioLessons = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      courseId: z.string().min(1).max(80),
      items: z
        .array(
          z.object({
            id: z.string().max(80),
            module_id: z.string().max(80),
            position: z.number().int().min(1).max(1000),
          })
        )
        .max(300),
    })
  )
  .handler(async ({ data, context }) => {
    const { service, academy } = await studioContext(context);
    const id = academy.id;
    await loadOwnedCourse(service, id, data.courseId);
    const [lessonsRes, modulesRes] = await Promise.all([
      service.entities.Lesson.filter(scoped(id, { course_id: data.courseId }), { limit: 300 }),
      service.entities.Module.filter(scoped(id, { course_id: data.courseId }), { limit: 100 }),
    ]);
    const lessonIds = new Set(page(lessonsRes).map((l) => l.id));
    const moduleIds = new Set(page(modulesRes).map((m) => m.id));
    const updates = data.items
      .filter((it) => lessonIds.has(it.id) && moduleIds.has(it.module_id))
      .map((it) => ({ id: it.id, module_id: it.module_id, position: it.position }));
    if (updates.length) await service.entities.Lesson.bulkUpdate(updates);
    return { ok: true };
  });

// ── Médiathèque privée ───────────────────────────────────────────────────────

export const listStudioResources = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { service, academy } = await studioContext(context);
    const id = academy.id;
    const [resourcesRes, lessonsRes, coursesRes] = await Promise.all([
      service.entities.StudioResource.filter(scoped(id), { sort: "-created_date", limit: 200 }),
      service.entities.Lesson.filter(scoped(id), { limit: 500 }),
      service.entities.Course.filter(scoped(id), { limit: 100 }),
    ]);
    const courseTitle = Object.fromEntries(page(coursesRes).map((c) => [c.id, c.title]));
    const usage = {};
    page(lessonsRes).forEach((l) => {
      (l.resource_ids ?? []).forEach((rid) => {
        if (!usage[rid]) usage[rid] = new Set();
        usage[rid].add(courseTitle[l.course_id] ?? "Formation");
      });
    });
    const resources = page(resourcesRes).map((r) => {
      const { extracted_text, ...rest } = r;
      return {
        ...rest,
        usedIn: Array.from(usage[r.id] ?? []),
        text_chars: String(extracted_text ?? "").length,
      };
    });
    const storageBytes = resources.reduce((s, r) => s + (r.size_bytes ?? 0), 0);
    return { resources, storageBytes };
  });

// Texte extrait d'une ressource (base de connaissances du mentor étudiant).
export const getStudioResourceKnowledge = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(80) }))
  .handler(async ({ data, context }) => {
    const { service, academy } = await studioContext(context);
    const resource = await service.entities.StudioResource.get(data.id).catch(() => null);
    if (!resource || resource.academy_id !== academy.id)
      throw Object.assign(new Error("Ressource introuvable"), { status: 404 });
    return {
      id: resource.id,
      title: resource.title ?? "",
      extracted_text: resource.extracted_text ?? "",
      student_visible: Boolean(resource.student_visible),
    };
  });

const RESOURCE_FIELDS = {
  title: "string",
  description: "string",
  kind: "string",
  folder: "string",
  mime_type: "string",
  size_bytes: "number",
  file_uri: "string",
  external_url: "string",
  duration_min: "number",
  tags: "strings",
  is_bonus_video: "boolean",
  extracted_text: "string",
  student_visible: "boolean",
};
const RESOURCE_KINDS = ["video", "audio", "document", "image", "presentation", "replay", "autre"];

export const saveStudioResource = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().max(80).optional(),
      patch: z.object({}).passthrough(),
    })
  )
  .handler(async ({ data, context }) => {
    const { service, academy } = await studioContext(context);
    const id = academy.id;
    const patch = pickFields(data.patch, RESOURCE_FIELDS);
    if (patch.kind && !RESOURCE_KINDS.includes(patch.kind)) patch.kind = "autre";
    if (data.id) {
      const existing = await service.entities.StudioResource.get(data.id).catch(() => null);
      if (!existing || existing.academy_id !== id)
        throw Object.assign(new Error("Ressource introuvable"), { status: 404 });
      return { resource: await service.entities.StudioResource.update(existing.id, patch) };
    }
    if (!patch.title || !String(patch.title).trim())
      throw Object.assign(new Error("Le titre de la ressource est obligatoire"), { status: 400 });
    if (!patch.file_uri && !patch.external_url)
      throw Object.assign(new Error("Ajoutez un fichier ou un lien externe"), { status: 400 });
    const created = await service.entities.StudioResource.create({
      academy_id: id,
      kind: "document",
      folder: "Général",
      ...patch,
      created_by_email: context.user.email,
    });
    return { resource: created };
  });

export const deleteStudioResource = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(80) }))
  .handler(async ({ data, context }) => {
    const { service, academy } = await studioContext(context);
    const existing = await service.entities.StudioResource.get(data.id).catch(() => null);
    if (!existing || existing.academy_id !== academy.id)
      throw Object.assign(new Error("Ressource introuvable"), { status: 404 });
    await service.entities.StudioResource.delete(data.id);
    return { ok: true };
  });

export const getStudioResourceUrl = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(80) }))
  .handler(async ({ data, context }) => {
    const { service, academy } = await studioContext(context);
    const resource = await service.entities.StudioResource.get(data.id).catch(() => null);
    if (!resource || resource.academy_id !== academy.id)
      throw Object.assign(new Error("Ressource introuvable"), { status: 404 });
    if (!resource.file_uri) return { url: resource.external_url ?? "" };
    const signed = await service.integrations.Core.CreateFileSignedUrl({
      file_uri: resource.file_uri,
      expires_in: 600,
    });
    return { url: signed?.signed_url ?? "" };
  });

// ── Évaluations (leçons de type quiz / exercice / étude de cas) ──────────────

export const listStudioAssessments = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { service, academy } = await studioContext(context);
    const id = academy.id;
    const [lessonsRes, coursesRes, modulesRes, subsRes] = await Promise.all([
      service.entities.Lesson.filter(scoped(id), { sort: "-updated_date", limit: 500 }),
      service.entities.Course.filter(scoped(id), { limit: 100 }),
      service.entities.Module.filter(scoped(id), { limit: 400 }),
      service.entities.QuizSubmission.filter(scoped(id), { limit: 500 }),
    ]);
    const courseTitle = Object.fromEntries(page(coursesRes).map((c) => [c.id, c.title]));
    const moduleTitle = Object.fromEntries(page(modulesRes).map((m) => [m.id, m.title]));
    const subs = page(subsRes);
    const assessments = page(lessonsRes)
      .filter((l) => ["quiz", "exercice", "etude_cas"].includes(l.lesson_type))
      .map((l) => {
        const mine = subs.filter((s) => s.lesson_id === l.id);
        return {
          id: l.id,
          courseId: l.course_id,
          courseTitle: courseTitle[l.course_id] ?? "Formation",
          moduleTitle: moduleTitle[l.module_id] ?? "",
          title: l.title,
          lesson_type: l.lesson_type,
          archived: Boolean(l.archived),
          questions: l.quiz?.questions?.length ?? 0,
          passing_score: l.quiz?.passing_score ?? 70,
          attempts: l.quiz?.attempts ?? 1,
          submissions: mine.length,
          pending: mine.filter((s) => s.status === "à corriger").length,
        };
      });
    return { assessments };
  });

// ── Suivi pédagogique ────────────────────────────────────────────────────────

export const getStudioFollowUp = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ courseId: z.string().max(80).optional() }).optional())
  .handler(async ({ data, context }) => {
    const { service, academy } = await studioContext(context);
    const id = academy.id;
    const query = scoped(id, data?.courseId ? { course_id: data.courseId } : {});
    const [enrollmentsRes, lessonsRes, progressRes, profilesRes, certificatesRes, coursesRes] =
      await Promise.all([
        service.entities.Enrollment.filter(query, { sort: "-updated_date", limit: 500 }),
        service.entities.Lesson.filter(scoped(id), { limit: 600 }),
        service.entities.LessonProgress.filter(query, { limit: 1000 }),
        service.entities.StudentProfile.filter(scoped(id), { limit: 500 }),
        service.entities.Certificate.filter(query, { limit: 300 }),
        service.entities.Course.filter(scoped(id), { limit: 100 }),
      ]);
    const lessons = page(lessonsRes).filter((l) => !l.archived);
    const progress = page(progressRes);
    const profiles = Object.fromEntries(page(profilesRes).map((p) => [p.user_email, p]));
    const certificates = page(certificatesRes);
    const cutoff = Date.now() - 14 * 24 * 3600 * 1000;

    const learners = page(enrollmentsRes).map((e) => {
      const done = progress.filter(
        (p) => p.user_email === e.user_email && p.course_id === e.course_id && p.completed
      );
      const total = lessons.filter((l) => l.course_id === e.course_id).length;
      const lastActivity =
        progress
          .filter((p) => p.user_email === e.user_email && p.course_id === e.course_id)
          .map((p) => p.updated_date ?? "")
          .sort()
          .pop() ||
        e.updated_date ||
        e.created_date;
      const profile = profiles[e.user_email];
      const cert = certificates.find(
        (c) => c.user_email === e.user_email && c.course_id === e.course_id
      );
      return {
        id: e.id,
        courseId: e.course_id,
        courseTitle: e.course_title ?? "",
        email: e.user_email,
        name: e.student_name || profile?.full_name || e.user_email,
        avatarUrl: profile?.avatar_url ?? "",
        progress: e.progress_percent ?? 0,
        completedLessons: done.length,
        totalLessons: total,
        status: e.status ?? "en cours",
        lastActivity,
        inactive: new Date(lastActivity ?? 0).getTime() < cutoff,
        certificate: cert ? { id: cert.id, code: cert.code, issued_date: cert.issued_date } : null,
      };
    });

    const followUps = page(
      await service.entities.FollowUp.filter(scoped(id), { sort: "-created_date", limit: 30 })
    );
    return {
      courses: page(coursesRes)
        .filter((c) => c.status !== "archivée")
        .map((c) => ({ id: c.id, title: c.title })),
      learners,
      followUps,
    };
  });

export const prepareFollowUp = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      courseId: z.string().max(80).optional(),
      studentEmail: z.string().max(160),
      studentName: z.string().max(160),
      message: z.string().min(4).max(2000),
    })
  )
  .handler(async ({ data, context }) => {
    const { service, academy } = await studioContext(context);
    const course = data.courseId ? await loadOwnedCourse(service, academy.id, data.courseId) : null;
    const created = await service.entities.FollowUp.create({
      academy_id: academy.id,
      course_id: course?.id ?? "",
      course_title: course?.title ?? "",
      student_email: data.studentEmail,
      student_name: data.studentName,
      message: data.message,
      status: "préparée",
      prepared_by: context.user.email,
    });
    return { followUp: created };
  });

// ── Certificats ──────────────────────────────────────────────────────────────

export const getStudioCertificates = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { service, academy } = await studioContext(context);
    const id = academy.id;
    const [settingsRes, certsRes, coursesRes] = await Promise.all([
      service.entities.CertificateSettings.filter(scoped(id), { limit: 1 }),
      service.entities.Certificate.filter(scoped(id), { sort: "-issued_date", limit: 200 }),
      service.entities.Course.filter(scoped(id), { limit: 100 }),
    ]);
    const courseTitle = Object.fromEntries(page(coursesRes).map((c) => [c.id, c.title]));
    return {
      settings: page(settingsRes)[0] ?? null,
      certificates: page(certsRes).map((c) => ({
        ...c,
        courseTitle: c.course_title || courseTitle[c.course_id] || "Formation",
      })),
      academy: {
        name: academy.name,
        logo_url: academy.logo_url ?? "",
        coach_name: academy.coach_name ?? "",
        primary_color: academy.primary_color ?? "",
        accent_color: academy.accent_color ?? "",
      },
      courses: page(coursesRes)
        .filter((c) => c.status !== "archivée")
        .map((c) => ({
          id: c.id,
          title: c.title,
          certificate_enabled: c.certificate_enabled !== false,
          certificate_title: c.certificate_title ?? "",
          certificate_conditions: c.certificate_conditions ?? "",
        })),
    };
  });

export const saveCertificateSettings = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ patch: z.object({}).passthrough() }))
  .handler(async ({ data, context }) => {
    const { service, academy } = await studioContext(context);
    const id = academy.id;
    const fields = {
      title: "string",
      signer_name: "string",
      signer_role: "string",
      signature_url: "string",
      logo_url: "string",
      primary_color: "string",
      secondary_color: "string",
      conditions: "string",
      enabled: "boolean",
    };
    const patch = pickFields(data.patch, fields);
    const existing = page(
      await service.entities.CertificateSettings.filter(scoped(id), { limit: 1 })
    )[0];
    if (existing) {
      return { settings: await service.entities.CertificateSettings.update(existing.id, patch) };
    }
    const created = await service.entities.CertificateSettings.create({
      academy_id: id,
      title: "Certificat de réussite",
      enabled: true,
      ...patch,
    });
    return { settings: created };
  });

// ── Prévisualisation coach (aucune inscription, progression ni certificat) ──

export const getStudioPreview = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ courseId: z.string().min(1).max(80) }))
  .handler(async ({ data, context }) => {
    const { service, academy } = await studioContext(context);
    const id = academy.id;
    const course = await loadOwnedCourse(service, id, data.courseId);
    const [modulesRes, lessonsRes] = await Promise.all([
      service.entities.Module.filter(scoped(id, { course_id: course.id }), { sort: "position", limit: 100 }),
      service.entities.Lesson.filter(scoped(id, { course_id: course.id }), { sort: "position", limit: 300 }),
    ]);
    return {
      course,
      modules: page(modulesRes).filter((m) => !m.archived),
      lessons: page(lessonsRes).filter((l) => !l.archived),
      academy: {
        name: academy.name,
        logo_url: academy.logo_url ?? "",
        coach_name: academy.coach_name ?? "",
      },
    };
  });
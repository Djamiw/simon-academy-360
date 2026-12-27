import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { getUsage, releaseQuota, reserveQuota } from "@/lib/aiQuota.server";
import { recordLessonProgress } from "@/lib/progress.server";
import {
  buildMentorAnswer,
  isSourceAllowed,
  isStaffCaller,
  loadStudentAccess,
  loadStudentKnowledge,
  sanitizeSource,
} from "@/lib/mentorKnowledge.server";
import {
  getDefaultAcademy,
  getMembership,
  isPlatformAdmin,
  moduleEnabled,
  requireAcademyMember,
} from "@/lib/tenant.server";

const page = (res) => (Array.isArray(res) ? res : res?.items ?? []);
const today = () => new Date().toISOString();
const scoped = (academyId, query = {}) => ({ ...query, academy_id: academyId });

// Contexte étudiant : académie résolue côté serveur, appartenance vérifiée.
async function studentContext(context, options = {}) {
  const service = context.getBase44().asServiceRole;
  const academy = await getDefaultAcademy(service);
  const access = await requireAcademyMember(service, context.user, academy, options);
  return { service, academy, ...access };
}

async function loadProfile(service, email, academyId) {
  const found = page(
    await service.entities.StudentProfile.filter(
      scoped(academyId, { user_email: email }),
      { limit: 1 }
    )
  );
  return found[0] ?? null;
}

async function hasCourseAccess(service, email, academyId, course, isStaff) {
  if (isStaff || course?.is_free) return true;
  const enr = page(
    await service.entities.Enrollment.filter(
      scoped(academyId, { user_email: email, course_id: course.id }),
      { limit: 1 }
    )
  );
  return enr.length > 0;
}

export const getMyProfile = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const service = context.getBase44().asServiceRole;
    const academy = await getDefaultAcademy(service);
    const membership = await getMembership(service, context.user, academy.id);
    if (!membership && !isPlatformAdmin(context.user)) return { profile: null };
    const profile = await loadProfile(service, context.user.email, academy.id);
    return { profile };
  });

export const getStudentSpace = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const service = context.getBase44().asServiceRole;
    const academy = await getDefaultAcademy(service);
    const academyId = academy.id;
    const membership = await getMembership(service, context.user, academyId);
    // Un visiteur connecté sans appartenance est dirigé vers l'inscription.
    if (!membership && !isPlatformAdmin(context.user)) return { profile: null, needsOnboarding: true };

    const email = context.user.email;
    const profile = await loadProfile(service, email, academyId);
    if (!profile) return { profile: null, needsOnboarding: true };

    if (profile.avatar_url && !/^https?:\/\//.test(profile.avatar_url)) {
      try {
        const signed = await service.integrations.Core.CreateFileSignedUrl({
          file_uri: profile.avatar_url,
        });
        profile.avatarUrl = signed?.signed_url ?? "";
      } catch {
        profile.avatarUrl = "";
      }
    } else {
      profile.avatarUrl = profile.avatar_url ?? "";
    }

    const [enrollments, certificates, goals, habits, notifications, courses, events, tiers, mentorUsage] =
      await Promise.all([
        service.entities.Enrollment.filter(scoped(academyId, { user_email: email }), { sort: "-updated_date", limit: 40 }),
        service.entities.Certificate.filter(scoped(academyId, { user_email: email }), { limit: 40 }),
        service.entities.Goal.filter(scoped(academyId, { user_email: email }), { sort: "-created_date", limit: 40 }),
        service.entities.Habit.filter(scoped(academyId, { user_email: email }), { limit: 20 }),
        service.entities.Notification.filter(scoped(academyId, { user_email: email }), { sort: "-created_date", limit: 10 }),
        moduleEnabled(academy, "formations")
          ? service.entities.Course.filter(scoped(academyId, { published: true }), { limit: 60 })
          : [],
        moduleEnabled(academy, "conferences")
          ? service.entities.Event.filter(scoped(academyId), { sort: "date", limit: 4 })
          : [],
        moduleEnabled(academy, "conferences")
          ? service.entities.TicketTier.filter(scoped(academyId), { limit: 200 })
          : [],
        getUsage(service, { email, feature: "mentor", academyId }),
      ]);

    const enrollList = page(enrollments);
    const courseList = page(courses);
    const interests = profile.interests ?? [];
    const recommended = courseList
      .filter((c) => !enrollList.some((e) => e.course_id === c.id))
      .sort((a, c) => {
        const sa = interests.includes(a.category) ? 1 : 0;
        const sc = interests.includes(c.category) ? 1 : 0;
        return sc - sa || (c.rating ?? 0) - (a.rating ?? 0);
      })
      .slice(0, 6);

    const current = enrollList.find((e) => e.status !== "terminé") ?? enrollList[0] ?? null;
    let nextLesson = null;
    if (current) {
      const lessons = page(
        await service.entities.Lesson.filter(
          scoped(academyId, { course_id: current.course_id }),
          { sort: "position", limit: 200 }
        )
      );
      const done = page(
        await service.entities.LessonProgress.filter(
          scoped(academyId, { user_email: email, course_id: current.course_id, completed: true }),
          { limit: 200 }
        )
      ).map((p) => p.lesson_id);
      nextLesson = lessons.find((l) => !done.includes(l.id)) ?? lessons[0] ?? null;
      current.lessons_total = lessons.length;
      current.lessons_done = done.length;
      current.minutes_left = lessons
        .filter((l) => !done.includes(l.id))
        .reduce((sum, l) => sum + (l.duration_min ?? 0), 0);
    }

    const tierList = page(tiers);
    const upcoming = page(events).map((e) => ({
      ...e,
      tiers: tierList.filter((t) => t.event_id === e.id),
    }));

    return {
      academyName: academy.name,
      assistantName: academy.ai_assistant_name || "Mon mentor IA",
      profile,
      current,
      nextLesson,
      enrollments: enrollList,
      certificates: page(certificates),
      goals: page(goals),
      habits: page(habits),
      notifications: page(notifications),
      recommendations: recommended,
      events: upcoming,
      mentorUsage,
      stats: {
        courses_started: enrollList.length,
        courses_completed: enrollList.filter((e) => e.status === "terminé").length,
        hours_learned: Math.round(
          enrollList.reduce((s, e) => s + ((e.progress_percent ?? 0) / 100) * 12, 0)
        ),
        xp: profile.xp ?? 0,
        streak: profile.streak ?? 0,
      },
    };
  });

export const saveOnboarding = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      full_name: z.string().min(2).max(80),
      avatar_url: z.string().max(400).optional(),
      phone: z.string().max(30).optional(),
      country: z.string().max(60).optional(),
      city: z.string().max(60).optional(),
      profession: z.string().max(80).optional(),
      audience: z.string().max(60).optional(),
      interests: z.array(z.string().max(60)).max(20),
      level: z.string().max(40).optional(),
      goals: z.array(z.string().max(120)).max(12),
      main_goal: z.string().max(160).optional(),
      daily_minutes: z.number().int().min(5).max(480),
      formats: z.array(z.string().max(40)).max(10),
      diagnostic: z.record(z.string(), z.string()).optional(),
      learning_path_id: z.string().max(80).optional(),
      learning_path_title: z.string().max(120).optional(),
      start_course_id: z.string().max(80).optional(),
    })
  )
  .handler(async ({ data, context }) => {
    const b = context.getBase44();
    const service = b.asServiceRole;
    const academy = await getDefaultAcademy(service);
    const academyId = academy.id;
    const email = context.user.email;

    const base = {
      ...data,
      academy_id: academyId,
      user_email: email,
      onboarding_complete: true,
    };

    const existing = await loadProfile(service, email, academyId);
    const profile = existing
      ? await b.entities.StudentProfile.update(existing.id, base)
      : await b.entities.StudentProfile.create({
          ...base,
          xp: 120,
          streak: 1,
          status: "actif",
        });

    // Adhésion étudiante créée côté serveur (l'utilisateur ne choisit jamais son rôle).
    const membership = await getMembership(service, context.user, academyId);
    if (!membership) {
      await service.entities.AcademyMembership.create({
        academy_id: academyId,
        user_id: context.user.id,
        user_email: email,
        academy_role: "STUDENT",
        status: "actif",
        permissions: [],
        joined_at: today(),
        invited_by: "inscription",
      });
    }

    if (data.start_course_id && moduleEnabled(academy, "formations")) {
      const already = page(
        await b.entities.Enrollment.filter(
          scoped(academyId, { user_email: email, course_id: data.start_course_id }),
          { limit: 1 }
        )
      );
      const course = await service.entities.Course.get(data.start_course_id).catch(() => null);
      if (!already.length && course && course.academy_id === academyId && course.is_free === true) {
        await b.entities.Enrollment.create({
          academy_id: academyId,
          course_id: course.id,
          course_title: course.title,
          cover_url: course.cover_url,
          user_email: email,
          student_name: data.full_name,
          progress_percent: 0,
          status: "en cours",
          started_date: today(),
        });
      }
    }

    return { profile };
  });

export const updateMyProfile = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      full_name: z.string().min(2).max(80),
      city: z.string().max(60).optional(),
      country: z.string().max(60).optional(),
      profession: z.string().max(80).optional(),
      main_goal: z.string().max(160).optional(),
      daily_minutes: z.number().int().min(5).max(480).optional(),
      avatar_url: z.string().max(400).optional(),
      goals: z.array(z.string().max(120)).max(12).optional(),
    })
  )
  .handler(async ({ data, context }) => {
    const b = context.getBase44();
    const service = b.asServiceRole;
    const academy = await getDefaultAcademy(service);
    await requireAcademyMember(service, context.user, academy);
    const existing = await loadProfile(service, context.user.email, academy.id);
    if (!existing) throw new Error("Profil introuvable");
    const patch = { ...data };
    if (patch.avatar_url === undefined) delete patch.avatar_url;
    const profile = await b.entities.StudentProfile.update(existing.id, patch);
    return { profile };
  });

export const enrollCourse = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ courseId: z.string().min(1).max(80) }))
  .handler(async ({ data, context }) => {
    const b = context.getBase44();
    const service = b.asServiceRole;
    const academy = await getDefaultAcademy(service);
    await requireAcademyMember(service, context.user, academy, { module: "formations" });
    const academyId = academy.id;
    const email = context.user.email;

    const course = await service.entities.Course.get(data.courseId).catch(() => null);
    // Isolation : une formation d'une autre académie est introuvable ici.
    if (!course || course.academy_id !== academyId) throw new Error("Formation introuvable");

    const existing = page(
      await service.entities.Enrollment.filter(
        scoped(academyId, { user_email: email, course_id: course.id }),
        { limit: 1 }
      )
    );
    if (existing.length) return { enrollment: existing[0], created: false };

    // Une formation payante n'est débloquée qu'après un paiement confirmé côté serveur.
    if (course.is_free !== true) {
      const paid = page(
        await service.entities.Payment.filter(
          scoped(academyId, {
            kind: "formation",
            related_id: course.id,
            payer_email: email,
            status: "payé",
          }),
          { limit: 1 }
        )
      );
      if (!paid.length) {
        throw Object.assign(new Error("Paiement requis pour cette formation"), {
          status: 402,
          code: "PAYMENT_REQUIRED",
        });
      }
    }

    const profile = await loadProfile(service, email, academyId);
    const enrollment = await b.entities.Enrollment.create({
      academy_id: academyId,
      course_id: course.id,
      course_title: course.title,
      cover_url: course.cover_url,
      user_email: email,
      student_name: profile?.full_name ?? context.user.full_name ?? "",
      progress_percent: 0,
      status: "en cours",
      started_date: today(),
    });
    return { enrollment, created: true };
  });

// Full lesson content is only returned to students with a valid access right
// (enrolled student, free course or staff). Other members get a preview.
export const getCoursePlayer = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ courseId: z.string().min(1).max(80) }))
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const academy = await getDefaultAcademy(service);
    const access = await requireAcademyMember(service, context.user, academy, { module: "formations" });
    const academyId = academy.id;
    const email = context.user.email;

    const course = await service.entities.Course.get(data.courseId).catch(() => null);
    if (!course || course.academy_id !== academyId) throw new Error("Formation introuvable");

    const isStaff = isPlatformAdmin(context.user) || !["STUDENT"].includes(access.role);
    const allowed = await hasCourseAccess(service, email, academyId, course, isStaff);
    const [modules, lessons, enrollment, progress] = await Promise.all([
      service.entities.Module.filter(scoped(academyId, { course_id: course.id }), { sort: "position", limit: 60 }),
      service.entities.Lesson.filter(scoped(academyId, { course_id: course.id }), { sort: "position", limit: 200 }),
      service.entities.Enrollment.filter(scoped(academyId, { user_email: email, course_id: course.id }), { limit: 1 }),
      service.entities.LessonProgress.filter(scoped(academyId, { user_email: email, course_id: course.id }), { limit: 200 }),
    ]);
    // Les bonnes réponses des évaluations ne sont jamais envoyées au navigateur :
    // l'étudiant passe ses quiz via les fonctions serveur dédiées (assessments.js).
    const lessonList = page(lessons).map((l) => {
      if (!allowed) {
        return {
          id: l.id,
          module_id: l.module_id,
          title: l.title,
          position: l.position,
          duration_min: l.duration_min,
        };
      }
      const { quiz, ...safe } = l;
      return safe;
    });
    return {
      course,
      modules: page(modules),
      lessons: lessonList,
      enrollment: page(enrollment)[0] ?? null,
      progress: page(progress),
      locked: !allowed,
    };
  });

// Fichiers pédagogiques privés (vidéo, audio, document) : liens signés temporaires
// délivrés uniquement après vérification de l'accès à la formation.
export const getLessonFileUrl = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ courseId: z.string().min(1).max(80), lessonId: z.string().min(1).max(80) }))
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const academy = await getDefaultAcademy(service);
    const access = await requireAcademyMember(service, context.user, academy, { module: "formations" });
    const academyId = academy.id;
    const course = await service.entities.Course.get(data.courseId).catch(() => null);
    if (!course || course.academy_id !== academyId) throw new Error("Formation introuvable");
    const lesson = await service.entities.Lesson.get(data.lessonId).catch(() => null);
    if (!lesson || lesson.academy_id !== academyId || lesson.course_id !== course.id)
      throw new Error("Leçon introuvable");
    const isStaff = isPlatformAdmin(context.user) || access.role !== "STUDENT";
    const allowed =
      (await hasCourseAccess(service, context.user.email, academyId, course, isStaff)) ||
      lesson.is_free_preview === true;
    if (!allowed) throw Object.assign(new Error("Accès refusé à cette leçon"), { status: 403 });
    const sign = async (value) => {
      if (!value || /^https?:\/\//.test(value)) return value || "";
      const res = await service.integrations.Core.CreateFileSignedUrl({
        file_uri: value,
        expires_in: 900,
      });
      return res?.signed_url ?? "";
    };
    const [video_url, audio_url, file_url, slide_url] = await Promise.all([
      sign(lesson.video_url),
      sign(lesson.audio_url),
      sign(lesson.file_url),
      sign(lesson.slide_url),
    ]);
    return { video_url, audio_url, file_url, slide_url };
  });

export const saveLessonProgress = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      courseId: z.string().min(1).max(80),
      lessonId: z.string().min(1).max(80),
      completed: z.boolean().optional(),
      notes: z.string().max(4000).optional(),
      favorite: z.boolean().optional(),
    })
  )
  .handler(async ({ data, context }) => {
    const b = context.getBase44();
    const service = b.asServiceRole;
    const academy = await getDefaultAcademy(service);
    const access = await requireAcademyMember(service, context.user, academy, { module: "formations" });
    const academyId = academy.id;
    const email = context.user.email;

    const course = await service.entities.Course.get(data.courseId).catch(() => null);
    if (!course || course.academy_id !== academyId) throw new Error("Formation introuvable");

    const enrollmentRows = page(
      await service.entities.Enrollment.filter(
        scoped(academyId, { user_email: email, course_id: data.courseId }),
        { limit: 1 }
      )
    );
    const enrollment = enrollmentRows[0] ?? null;
    const isStaff = isPlatformAdmin(context.user) || access.role !== "STUDENT";
    if (!enrollment && !course.is_free && !isStaff) {
      throw new Error("Inscription requise pour suivre cette formation");
    }

    const patch = {};
    if (data.completed !== undefined) patch.completed = data.completed;
    if (data.notes !== undefined) patch.notes = data.notes;
    if (data.favorite !== undefined) patch.favorite = data.favorite;

    // Progression et certificat : logique partagée (voir progress.server.js).
    const { percent } = await recordLessonProgress({
      service,
      academyId,
      email,
      course,
      enrollment,
      studentName: enrollment?.student_name ?? context.user.full_name ?? "",
      lessonId: data.lessonId,
      patch,
    });

    return { percent };
  });

export const getTransformation = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const b = context.getBase44();
    const service = b.asServiceRole;
    const academy = await getDefaultAcademy(service);
    await requireAcademyMember(service, context.user, academy);
    const academyId = academy.id;
    const email = context.user.email;
    const [goals, habits, journal, certificates, profile] = await Promise.all([
      b.entities.Goal.filter(scoped(academyId, { user_email: email }), { sort: "-created_date", limit: 40 }),
      b.entities.Habit.filter(scoped(academyId, { user_email: email }), { limit: 20 }),
      b.entities.JournalEntry.filter(scoped(academyId, { user_email: email }), { sort: "-date", limit: 20 }),
      service.entities.Certificate.filter(scoped(academyId, { user_email: email }), { limit: 20 }),
      loadProfile(service, email, academyId),
    ]);
    return {
      goals: page(goals),
      habits: page(habits),
      journal: page(journal),
      certificates: page(certificates),
      profile,
    };
  });

export const saveGoal = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      title: z.string().min(3).max(140),
      horizon: z.enum(["court terme", "long terme"]),
      category: z.string().max(40).optional(),
      target_date: z.string().max(30).optional(),
      progress: z.number().min(0).max(100).optional(),
    })
  )
  .handler(async ({ data, context }) => {
    const b = context.getBase44();
    const academy = await getDefaultAcademy(b.asServiceRole);
    await requireAcademyMember(b.asServiceRole, context.user, academy);
    const goal = await b.entities.Goal.create({
      ...data,
      academy_id: academy.id,
      user_email: context.user.email,
      progress: data.progress ?? 0,
      status: "en cours",
    });
    return { goal };
  });

export const updateGoal = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().min(1).max(80),
      progress: z.number().min(0).max(100).optional(),
      status: z.enum(["en cours", "atteint", "abandonné"]).optional(),
    })
  )
  .handler(async ({ data, context }) => {
    const b = context.getBase44();
    const academy = await getDefaultAcademy(b.asServiceRole);
    await requireAcademyMember(b.asServiceRole, context.user, academy);
    const { id, ...patch } = data;
    await b.entities.Goal.update(id, patch);
    return { ok: true };
  });

export const deleteGoal = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(80) }))
  .handler(async ({ data, context }) => {
    const b = context.getBase44();
    const academy = await getDefaultAcademy(b.asServiceRole);
    await requireAcademyMember(b.asServiceRole, context.user, academy);
    await b.entities.Goal.delete(data.id);
    return { ok: true };
  });

export const saveHabit = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ title: z.string().min(2).max(100) }))
  .handler(async ({ data, context }) => {
    const b = context.getBase44();
    const academy = await getDefaultAcademy(b.asServiceRole);
    await requireAcademyMember(b.asServiceRole, context.user, academy);
    const habit = await b.entities.Habit.create({
      academy_id: academy.id,
      user_email: context.user.email,
      title: data.title,
      streak: 0,
      history: [],
    });
    return { habit };
  });

export const toggleHabit = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(80), date: z.string().max(20) }))
  .handler(async ({ data, context }) => {
    const b = context.getBase44();
    const academy = await getDefaultAcademy(b.asServiceRole);
    await requireAcademyMember(b.asServiceRole, context.user, academy);
    const habit = await b.entities.Habit.get(data.id);
    const history = habit.history ?? [];
    const has = history.includes(data.date);
    const next = has ? history.filter((d) => d !== data.date) : [...history, data.date];
    await b.entities.Habit.update(habit.id, {
      history: next,
      streak: has ? Math.max(0, (habit.streak ?? 1) - 1) : (habit.streak ?? 0) + 1,
      last_done: has ? habit.last_done : data.date,
    });
    return { ok: true };
  });

export const saveJournalEntry = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      date: z.string().max(30),
      mood: z.string().max(30).optional(),
      wins: z.string().max(2000).optional(),
      struggles: z.string().max(2000).optional(),
      note: z.string().max(4000).optional(),
    })
  )
  .handler(async ({ data, context }) => {
    const b = context.getBase44();
    const academy = await getDefaultAcademy(b.asServiceRole);
    await requireAcademyMember(b.asServiceRole, context.user, academy);
    const entry = await b.entities.JournalEntry.create({
      ...data,
      academy_id: academy.id,
      user_email: context.user.email,
    });
    return { entry };
  });

// Source citée par le mentor (leçon ou ressource étudiante).
const MENTOR_SOURCE = z.object({
  type: z.enum(["lesson", "resource"]),
  id: z.string().min(1).max(80),
  courseId: z.string().max(80).optional(),
  courseTitle: z.string().max(200).optional(),
  title: z.string().max(200).optional(),
  timestamp: z.string().max(12).optional(),
});

const MENTOR_MESSAGE = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().max(4000),
  sources: z.array(MENTOR_SOURCE).max(8).optional(),
  suggestion: MENTOR_SOURCE.optional(),
});

// Historique du mentor : isolé par académie (et par utilisateur via la règle RLS propriétaire).
// Les sources enregistrées sont recontrôlées côté serveur à chaque rechargement :
// une leçon dépubliée ou une ressource retirée n'est plus proposée.
export const getMentorConversation = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const b = context.getBase44();
    const service = b.asServiceRole;
    const { academy, role } = await studentContext(context, { module: "mentor" });
    const rows = page(
      await b.entities.AIConversation.filter(
        scoped(academy.id, { user_email: context.user.email }),
        { sort: "-updated_date", limit: 1 }
      )
    );
    const conv = rows[0];
    if (!conv) return { id: null, messages: [] };
    const messages = conv.messages ?? [];
    const needsCheck = messages.some((m) => (m.sources ?? []).length || m.suggestion);
    const access = needsCheck
      ? await loadStudentAccess(service, {
          academy,
          email: context.user.email,
          isStaff: isStaffCaller(context.user, role),
        })
      : null;
    const safe = messages.map((m) => {
      const next = { role: m.role, content: m.content };
      const sources = (m.sources ?? [])
        .filter((s) => isSourceAllowed(s, access))
        .map(sanitizeSource);
      if (sources.length) next.sources = sources;
      if (m.suggestion && isSourceAllowed(m.suggestion, access))
        next.suggestion = sanitizeSource(m.suggestion);
      return next;
    });
    return { id: conv.id, messages: safe };
  });

export const saveMentorConversation = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().max(80).nullable().optional(),
      messages: z.array(MENTOR_MESSAGE).max(60),
    })
  )
  .handler(async ({ data, context }) => {
    const b = context.getBase44();
    const service = b.asServiceRole;
    const academy = await getDefaultAcademy(service);
    await requireAcademyMember(service, context.user, academy, { module: "mentor" });
    const now = new Date().toISOString();
    if (data.id) {
      await b.entities.AIConversation.update(data.id, { messages: data.messages, last_message_at: now });
      return { id: data.id };
    }
    const created = await b.entities.AIConversation.create({
      academy_id: academy.id,
      user_email: context.user.email,
      title: data.messages[0]?.content?.slice(0, 60) ?? "Conversation",
      messages: data.messages,
      last_message_at: now,
    });
    return { id: created.id };
  });

export const mentorChat = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      message: z.string().min(1).max(2000),
      history: z
        .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(4000) }))
        .max(20)
        .optional(),
      // Leçon ouverte / formation en cours dans le lecteur : simple priorité de recherche.
      context: z
        .object({
          courseId: z.string().max(80).optional(),
          lessonId: z.string().max(80).optional(),
        })
        .optional(),
    })
  )
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const { academy, role } = await studentContext(context, { module: "mentor" });
    const academyId = academy.id;
    const email = context.user.email;
    const isStaff = isStaffCaller(context.user, role);

    const quota = await reserveQuota(service, { email, feature: "mentor", academyId });
    if (!quota.allowed) {
      return { reply: "", quotaExceeded: true, message: quota.message, usage: { used: quota.used, limit: quota.limit } };
    }

    try {
      const [profile, enrollments, knowledge] = await Promise.all([
        loadProfile(service, email, academyId),
        service.entities.Enrollment.filter(scoped(academyId, { user_email: email }), { limit: 20 }),
        loadStudentKnowledge(service, { academy, email, isStaff }),
      ]);
      const enrollList = page(enrollments);
      const assistantName = academy.ai_assistant_name || "Mon mentor IA";
      const usage = { used: quota.used, limit: quota.limit };

      const learnerContext = [
        `Prénom et nom : ${profile?.full_name ?? context.user.full_name ?? "Étudiant"}`,
        `Ville : ${profile?.city ?? "non renseignée"} (${profile?.country ?? academy.country ?? "Burkina Faso"})`,
        `Profil : ${profile?.audience ?? profile?.profession ?? "non renseigné"}`,
        `Objectif principal : ${profile?.main_goal || (profile?.goals ?? []).join(", ") || "non renseigné"}`,
        `Niveau : ${profile?.level ?? "débutant"}`,
        `Temps disponible : ${profile?.daily_minutes ?? 20} minutes par jour`,
        `Parcours : ${profile?.learning_path_title ?? "à définir"}`,
        `Formations en cours : ${
          enrollList.map((e) => `${e.course_title} (${e.progress_percent ?? 0} %)`).join(" | ") ||
          "aucune pour le moment"
        }`,
      ].join("\n");

      const transcript = (data.history ?? [])
        .slice(-8)
        .map((m) => `${m.role === "user" ? "Étudiant" : "Mentor"}: ${m.content}`)
        .join("\n");

      // Recherche et rédaction uniquement à partir des contenus autorisés.
      const result = await buildMentorAnswer(service, {
        academy,
        assistantName,
        learnerContext,
        transcript,
        message: data.message,
        focusCourseId: data.context?.courseId,
        focusLessonId: data.context?.lessonId,
        knowledge,
      });
      return {
        reply: result.reply,
        sources: result.sources,
        suggestion: result.suggestion,
        usage,
      };
    } catch (error) {
      await releaseQuota(service, quota.logId);
      throw error;
    }
  });

// Ouverture d'une source citée par le mentor : l'accès est revérifié ici, au
// moment du clic, avant de délivrer un lien signé temporaire pour une ressource.
export const openMentorSource = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(80) }))
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const { academy, role } = await studentContext(context, { module: "mentor" });
    const access = await loadStudentAccess(service, {
      academy,
      email: context.user.email,
      isStaff: isStaffCaller(context.user, role),
    });
    const resource = access.resources.get(data.id);
    if (!resource)
      throw Object.assign(new Error("Accès refusé à cette ressource"), { status: 403 });
    let url = resource.external_url ?? "";
    if (resource.file_uri) {
      const signed = await service.integrations.Core.CreateFileSignedUrl({
        file_uri: resource.file_uri,
        expires_in: 600,
      });
      url = signed?.signed_url ?? "";
    }
    return { type: "resource", title: resource.title ?? "", url };
  });

export const askCoachAssistant = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ question: z.string().min(2).max(500), metrics: z.string().max(3000) }))
  .handler(async ({ context, data }) => {
    const service = context.getBase44().asServiceRole;
    const { academy } = await studentContext(context, { permission: "ai.use" });

    const quota = await reserveQuota(service, { email: context.user.email, feature: "direction", academyId: academy.id });
    if (!quota.allowed) {
      return { reply: "", quotaExceeded: true, message: quota.message, usage: { used: quota.used, limit: quota.limit } };
    }

    try {
      const reply = await service.integrations.Core.InvokeLLM({
        prompt: `Tu es l'Assistant de direction IA de ${academy.name}${academy.city ? ` (${academy.city}${academy.country ? `, ${academy.country}` : ""})` : ""}. Tu réponds au coach en français, de façon synthétique et actionnable.

Données réelles de l'académie :
${data.metrics}

Question du coach : ${data.question}

Réponds en 120 à 200 mots maximum : 1) la réponse chiffrée si possible, 2) deux recommandations concrètes, 3) une priorité pour aujourd'hui. N'invente aucun chiffre absent des données fournies.`,
      });
      return {
        reply: typeof reply === "string" ? reply : "",
        usage: { used: quota.used, limit: quota.limit },
      };
    } catch (error) {
      await releaseQuota(service, quota.logId);
      throw error;
    }
  });
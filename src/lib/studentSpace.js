import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { getUsage, releaseQuota, reserveQuota } from "@/lib/aiQuota.server";
import { randomChars } from "@/lib/ticketing.server";

const page = (res) => (Array.isArray(res) ? res : res?.items ?? []);
const today = () => new Date().toISOString();

async function loadProfile(b, email) {
  const found = page(await b.entities.StudentProfile.filter({ user_email: email }, { limit: 1 }));
  return found[0] ?? null;
}

async function hasCourseAccess(b, service, email, course, isAdmin) {
  if (isAdmin || course?.is_free) return true;
  const enr = page(
    await b.entities.Enrollment.filter({ user_email: email, course_id: course.id }, { limit: 1 })
  );
  return enr.length > 0;
}

export const getMyProfile = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const profile = await loadProfile(context.getBase44(), context.user.email);
    return { profile };
  });

export const getStudentSpace = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const b = context.getBase44();
    const service = b.asServiceRole;
    const email = context.user.email;
    const profile = await loadProfile(b, email);
    if (!profile) return { profile: null };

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
        b.entities.Enrollment.filter({ user_email: email }, { sort: "-updated_date", limit: 40 }),
        service.entities.Certificate.filter({ user_email: email }, { limit: 40 }),
        b.entities.Goal.filter({ user_email: email }, { sort: "-created_date", limit: 40 }),
        b.entities.Habit.filter({ user_email: email }, { limit: 20 }),
        b.entities.Notification.filter({ user_email: email }, { sort: "-created_date", limit: 10 }),
        b.entities.Course.filter({ published: true }, { limit: 60 }),
        b.entities.Event.list("date", 4),
        b.entities.TicketTier.list(undefined, 200),
        getUsage(service, { email, feature: "mentor" }),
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
          { course_id: current.course_id },
          { sort: "position", limit: 200 }
        )
      );
      const done = page(
        await b.entities.LessonProgress.filter(
          { user_email: email, course_id: current.course_id, completed: true },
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
    const email = context.user.email;
    const base = {
      ...data,
      academy_id: "simon-academy",
      user_email: email,
      onboarding_complete: true,
    };

    const existing = await loadProfile(b, email);
    const profile = existing
      ? await b.entities.StudentProfile.update(existing.id, base)
      : await b.entities.StudentProfile.create({
          ...base,
          xp: 120,
          streak: 1,
          status: "actif",
        });

    if (data.start_course_id) {
      const already = page(
        await b.entities.Enrollment.filter(
          { user_email: email, course_id: data.start_course_id },
          { limit: 1 }
        )
      );
      if (!already.length) {
        const course = await b.entities.Course.get(data.start_course_id);
        await b.entities.Enrollment.create({
          academy_id: "simon-academy",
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
    const email = context.user.email;
    const existing = await loadProfile(b, email);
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
    const email = context.user.email;
    const existing = page(
      await b.entities.Enrollment.filter({ user_email: email, course_id: data.courseId }, { limit: 1 })
    );
    if (existing.length) return { enrollment: existing[0], created: false };

    const course = await b.entities.Course.get(data.courseId);
    const profile = await loadProfile(b, email);
    const enrollment = await b.entities.Enrollment.create({
      academy_id: "simon-academy",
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
// (enrolled student, free course or coach). Other signed-in users get a preview.
export const getCoursePlayer = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ courseId: z.string().min(1).max(80) }))
  .handler(async ({ data, context }) => {
    const b = context.getBase44();
    const service = b.asServiceRole;
    const email = context.user.email;
    const course = await b.entities.Course.get(data.courseId);
    const allowed = await hasCourseAccess(b, service, email, course, context.user.role === "admin");
    const [modules, lessons, enrollment, progress] = await Promise.all([
      b.entities.Module.filter({ course_id: course.id }, { sort: "position", limit: 60 }),
      service.entities.Lesson.filter({ course_id: course.id }, { sort: "position", limit: 200 }),
      b.entities.Enrollment.filter({ user_email: email, course_id: course.id }, { limit: 1 }),
      b.entities.LessonProgress.filter({ user_email: email, course_id: course.id }, { limit: 200 }),
    ]);
    const lessonList = page(lessons).map((l) =>
      allowed
        ? l
        : {
            id: l.id,
            module_id: l.module_id,
            title: l.title,
            position: l.position,
            duration_min: l.duration_min,
          }
    );
    return {
      course,
      modules: page(modules),
      lessons: lessonList,
      enrollment: page(enrollment)[0] ?? null,
      progress: page(progress),
      locked: !allowed,
    };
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
    const email = context.user.email;
    const course = await b.entities.Course.get(data.courseId);
    const enrollmentRows = page(
      await b.entities.Enrollment.filter({ user_email: email, course_id: data.courseId }, { limit: 1 })
    );
    const enrollment = enrollmentRows[0] ?? null;
    if (!enrollment && !course.is_free && context.user.role !== "admin") {
      throw new Error("Inscription requise pour suivre cette formation");
    }

    const existing = page(
      await b.entities.LessonProgress.filter(
        { user_email: email, lesson_id: data.lessonId },
        { limit: 1 }
      )
    )[0];

    const patch = {};
    if (data.completed !== undefined) patch.completed = data.completed;
    if (data.notes !== undefined) patch.notes = data.notes;
    if (data.favorite !== undefined) patch.favorite = data.favorite;

    if (existing) await b.entities.LessonProgress.update(existing.id, patch);
    else
      await b.entities.LessonProgress.create({
        user_email: email,
        course_id: data.courseId,
        lesson_id: data.lessonId,
        completed: data.completed ?? false,
        notes: data.notes ?? "",
        favorite: data.favorite ?? false,
      });

    const [lessons, done] = await Promise.all([
      service.entities.Lesson.filter({ course_id: data.courseId }, { limit: 200 }),
      b.entities.LessonProgress.filter(
        { user_email: email, course_id: data.courseId, completed: true },
        { limit: 200 }
      ),
    ]);

    const lessonList = page(lessons);
    const doneList = page(done);
    const total = lessonList.length || 1;
    const percent = Math.min(100, Math.round((doneList.length / total) * 100));

    if (enrollment) {
      await b.entities.Enrollment.update(enrollment.id, {
        progress_percent: percent,
        last_lesson_id: data.lessonId,
        status: percent >= 100 ? "terminé" : "en cours",
        completed_date: percent >= 100 ? today() : undefined,
      });

      // Certificate: issued server-side only, after verifying the enrollment and
      // that every lesson of the course is completed. Never created by the client.
      const allDone =
        lessonList.length > 0 && lessonList.every((l) => doneList.some((p) => p.lesson_id === l.id));
      if (percent >= 100 && allDone) {
        const certs = page(
          await service.entities.Certificate.filter(
            { user_email: email, course_id: data.courseId },
            { limit: 1 }
          )
        );
        if (!certs.length) {
          await service.entities.Certificate.create({
            user_email: email,
            student_name: enrollment.student_name ?? context.user.full_name ?? "",
            course_id: course.id,
            course_title: course.title,
            issued_date: today(),
            code: `CERT-${randomChars(4)}-${randomChars(4)}`,
          });
        }
      }
    }

    return { percent };
  });

export const getTransformation = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const b = context.getBase44();
    const service = b.asServiceRole;
    const email = context.user.email;
    const [goals, habits, journal, certificates, profile] = await Promise.all([
      b.entities.Goal.filter({ user_email: email }, { sort: "-created_date", limit: 40 }),
      b.entities.Habit.filter({ user_email: email }, { limit: 20 }),
      b.entities.JournalEntry.filter({ user_email: email }, { sort: "-date", limit: 20 }),
      service.entities.Certificate.filter({ user_email: email }, { limit: 20 }),
      loadProfile(b, email),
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
    const goal = await b.entities.Goal.create({
      ...data,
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
    const { id, ...patch } = data;
    await b.entities.Goal.update(id, patch);
    return { ok: true };
  });

export const deleteGoal = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(80) }))
  .handler(async ({ data, context }) => {
    await context.getBase44().entities.Goal.delete(data.id);
    return { ok: true };
  });

export const saveHabit = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ title: z.string().min(2).max(100) }))
  .handler(async ({ data, context }) => {
    const habit = await context.getBase44().entities.Habit.create({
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
    const entry = await context.getBase44().entities.JournalEntry.create({
      ...data,
      user_email: context.user.email,
    });
    return { entry };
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
    })
  )
  .handler(async ({ data, context }) => {
    const b = context.getBase44();
    const service = b.asServiceRole;
    const email = context.user.email;

    const quota = await reserveQuota(service, { email, feature: "mentor" });
    if (!quota.allowed) {
      return { reply: "", quotaExceeded: true, message: quota.message, usage: { used: quota.used, limit: quota.limit } };
    }

    try {
      const profile = await loadProfile(b, email);
      const enrollments = page(
        await b.entities.Enrollment.filter({ user_email: email }, { limit: 20 })
      );

      const learnerContext = [
        `Prénom et nom : ${profile?.full_name ?? context.user.full_name ?? "Étudiant"}`,
        `Ville : ${profile?.city ?? "non renseignée"} (${profile?.country ?? "Burkina Faso"})`,
        `Profil : ${profile?.audience ?? profile?.profession ?? "non renseigné"}`,
        `Objectif principal : ${profile?.main_goal || (profile?.goals ?? []).join(", ") || "non renseigné"}`,
        `Niveau : ${profile?.level ?? "débutant"}`,
        `Temps disponible : ${profile?.daily_minutes ?? 20} minutes par jour`,
        `Parcours : ${profile?.learning_path_title ?? "à définir"}`,
        `Formations en cours : ${
          enrollments.map((e) => `${e.course_title} (${e.progress_percent ?? 0} %)`).join(" | ") ||
          "aucune pour le moment"
        }`,
      ].join("\n");

      const transcript = (data.history ?? [])
        .slice(-8)
        .map((m) => `${m.role === "user" ? "Étudiant" : "Mentor"}: ${m.content}`)
        .join("\n");

      const prompt = `Tu es « Mon Mentor IA », le mentor pédagogique de Simon Academy 360°, une académie africaine basée à Ouagadougou (Burkina Faso). Tu accompagnes des étudiants en entrepreneuriat, intelligence artificielle, finances, leadership et développement personnel.

Règles absolues :
- Réponds toujours en français, avec un ton chaleureux, direct et concret.
- Ne prétends jamais être le Coach Simon et n'invente jamais de propos, de citations ou d'engagements attribués au coach ou à l'académie.
- Ne promets aucun rendement financier. Pour la finance et le trading, reste sur des principes pédagogiques et rappelle les risques.
- Adapte chaque conseil au contexte burkinabè et africain (mobile money, marché local, contraintes réelles).
- Termine par une action précise à réaliser aujourd'hui.
- Reste concis : 150 à 250 mots, avec des listes courtes si utile.

Profil de l'étudiant :
${learnerContext}

${transcript ? `Échanges précédents :\n${transcript}\n` : ""}

Nouveau message de l'étudiant : ${data.message}`;

      const reply = await service.integrations.Core.InvokeLLM({ prompt });
      return {
        reply: typeof reply === "string" ? reply : reply?.reply ?? "",
        usage: { used: quota.used, limit: quota.limit },
      };
    } catch (error) {
      await releaseQuota(service, quota.logId);
      throw error;
    }
  });

export const askCoachAssistant = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ question: z.string().min(2).max(500), metrics: z.string().max(3000) }))
  .handler(async ({ context, data }) => {
    if (context.user.role !== "admin") throw new Error("Accès réservé au coach");
    const b = context.getBase44();
    const service = b.asServiceRole;

    const quota = await reserveQuota(service, { email: context.user.email, feature: "direction" });
    if (!quota.allowed) {
      return { reply: "", quotaExceeded: true, message: quota.message, usage: { used: quota.used, limit: quota.limit } };
    }

    try {
      const reply = await service.integrations.Core.InvokeLLM({
        prompt: `Tu es l'Assistant de direction IA de Simon Academy 360° (Ouagadougou, Burkina Faso). Tu réponds au coach en français, de façon synthétique et actionnable.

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
// Correction des copies par le coach (espace Studio pédagogique).
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { studioContext } from "@/lib/studioContext.server";
import { normalizeQuestions, passingScoreOf } from "@/lib/assessments";
import { recordLessonProgress } from "@/lib/progress.server";

const page = (res) => (Array.isArray(res) ? res : res?.items ?? []);
const today = () => new Date().toISOString();
const scoped = (academyId, query = {}) => ({ ...query, academy_id: academyId });

export const listStudioSubmissions = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z
      .object({
        courseId: z.string().max(80).optional(),
        lessonId: z.string().max(80).optional(),
      })
      .optional()
  )
  .handler(async ({ data, context }) => {
    const { service, academy } = await studioContext(context);
    const id = academy.id;
    const query = scoped(id, {});
    if (data?.courseId) query.course_id = data.courseId;
    if (data?.lessonId) query.lesson_id = data.lessonId;

    const [subsRes, lessonsRes] = await Promise.all([
      service.entities.QuizSubmission.filter(query, { sort: "-submitted_at", limit: 200 }),
      service.entities.Lesson.filter(scoped(id), { limit: 600 }),
    ]);
    const lessons = Object.fromEntries(page(lessonsRes).map((l) => [l.id, l]));

    return {
      submissions: page(subsRes).map((s) => {
        const lesson = lessons[s.lesson_id];
        const questions = normalizeQuestions(lesson?.quiz ?? {});
        return {
          id: s.id,
          courseId: s.course_id ?? "",
          courseTitle: s.course_title ?? "",
          lessonId: s.lesson_id ?? "",
          lessonTitle: s.lesson_title ?? "",
          lessonType: s.lesson_type ?? "quiz",
          email: s.user_email ?? "",
          name: s.student_name || s.user_email || "",
          status: s.status ?? "à corriger",
          percent: s.percent ?? 0,
          passed: Boolean(s.passed),
          score: s.score ?? 0,
          max_score: s.max_score ?? 0,
          feedback: s.feedback ?? "",
          submitted_at: s.submitted_at ?? s.created_date ?? "",
          corrected_at: s.corrected_at ?? "",
          corrected_by: s.corrected_by ?? "",
          attempt_number: s.attempt_number ?? 1,
          text_answer: s.text_answer ?? "",
          file_uri: s.file_uri ?? "",
          answers: s.answers ?? [],
          passing_score: passingScoreOf(lesson?.quiz ?? {}),
          questions,
        };
      }),
    };
  });

export const getStudioSubmissionFileUrl = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(80) }))
  .handler(async ({ data, context }) => {
    const { service, academy } = await studioContext(context);
    const sub = await service.entities.QuizSubmission.get(data.id).catch(() => null);
    if (!sub || sub.academy_id !== academy.id || !sub.file_uri)
      throw Object.assign(new Error("Fichier introuvable"), { status: 404 });
    if (/^https?:\/\//.test(sub.file_uri)) return { url: sub.file_uri };
    const signed = await service.integrations.Core.CreateFileSignedUrl({
      file_uri: sub.file_uri,
      expires_in: 600,
    });
    return { url: signed?.signed_url ?? "" };
  });

export const gradeStudioSubmission = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().min(1).max(80),
      grades: z
        .array(z.object({ questionId: z.string().max(80), points: z.number().min(0).max(1000) }))
        .max(100)
        .optional(),
      percent: z.number().min(0).max(100).optional(),
      feedback: z.string().max(4000).optional(),
    })
  )
  .handler(async ({ data, context }) => {
    const { service, academy } = await studioContext(context);
    const id = academy.id;
    const sub = await service.entities.QuizSubmission.get(data.id).catch(() => null);
    if (!sub || sub.academy_id !== id)
      throw Object.assign(new Error("Copie introuvable"), { status: 404 });

    const lesson = await service.entities.Lesson.get(sub.lesson_id).catch(() => null);
    if (!lesson || lesson.academy_id !== id)
      throw Object.assign(new Error("Leçon introuvable"), { status: 404 });

    const questions = normalizeQuestions(lesson.quiz ?? {});
    const passingScore = passingScoreOf(lesson.quiz ?? {});
    const feedback = String(data.feedback ?? sub.feedback ?? "").trim();

    let answers = sub.answers ?? [];
    let score = 0;
    let maxScore = 0;
    let percent = 0;

    if (questions.length > 0) {
      const gradeMap = Object.fromEntries((data.grades ?? []).map((g) => [g.questionId, g.points]));
      answers = questions.map((q) => {
        const prev =
          (sub.answers ?? []).find((a) => a.questionId === q.id) ??
          { questionId: q.id, answer: "", awarded: null };
        const raw = gradeMap[q.id] ?? prev.awarded ?? 0;
        const awarded = Math.max(0, Math.min(q.points, Number(raw) || 0));
        score += awarded;
        maxScore += q.points;
        return { ...prev, awarded };
      });
      percent = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;
    } else {
      score = Math.max(0, Math.min(100, Math.round(Number(data.percent) || 0)));
      maxScore = 100;
      percent = score;
    }

    const passed = percent >= passingScore;
    const updated = await service.entities.QuizSubmission.update(sub.id, {
      answers,
      score,
      max_score: maxScore,
      percent,
      passed,
      feedback,
      status: "corrigé",
      corrected_at: today(),
      corrected_by: context.user.full_name || context.user.email || "Coach",
    });

    // Copie validée : la leçon est marquée terminée pour l'étudiant.
    if (passed) {
      const course = await service.entities.Course.get(sub.course_id).catch(() => null);
      if (course && course.academy_id === id) {
        const enrollment =
          page(
            await service.entities.Enrollment.filter(
              scoped(id, { user_email: sub.user_email, course_id: course.id }),
              { limit: 1 }
            )
          )[0] ?? null;
        if (enrollment || course.is_free === true) {
          await recordLessonProgress({
            service,
            academyId: id,
            email: sub.user_email,
            course,
            enrollment,
            studentName: sub.student_name ?? "",
            lessonId: sub.lesson_id,
            patch: { completed: true },
          });
        }
      }
    }

    return { submission: updated };
  });
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { recordLessonProgress } from "@/lib/progress.server";
import { getDefaultAcademy, isPlatformAdmin, requireAcademyMember } from "@/lib/tenant.server";

const page = (res) => (Array.isArray(res) ? res : res?.items ?? []);
const today = () => new Date().toISOString();
const scoped = (academyId, query = {}) => ({ ...query, academy_id: academyId });

export const ASSESSMENT_TYPES = ["quiz", "exercice", "etude_cas"];
const CLOSED_TYPES = ["unique", "vrai_faux", "qcm"];
const AUTO_CORRECTION = "Correction automatique";

// Questions normalisées côté serveur : les bonnes réponses ne quittent jamais
// le serveur avant la correction.
export function normalizeQuestions(quiz) {
  return (quiz?.questions ?? [])
    .filter((q) => q && String(q.prompt ?? "").trim() !== "")
    .map((q, i) => ({
      id: q.id || `q${i + 1}`,
      type: CLOSED_TYPES.includes(q.type) ? q.type : "ouvert",
      prompt: q.prompt,
      options:
        q.type === "vrai_faux"
          ? ["vrai", "faux"]
          : (q.options ?? []).filter((o) => String(o ?? "").trim() !== ""),
      points: Number(q.points) > 0 ? Number(q.points) : 1,
      correct: q.correct ?? (q.type === "qcm" ? [] : ""),
      explanation: q.explanation ?? "",
    }));
}

export function passingScoreOf(quiz) {
  return quiz?.passing_score != null && Number.isFinite(Number(quiz.passing_score))
    ? Number(quiz.passing_score)
    : 70;
}

const sameSet = (a, b) => {
  const x = [...new Set((Array.isArray(a) ? a : []).map(String))].sort();
  const y = [...new Set((Array.isArray(b) ? b : []).map(String))].sort();
  return x.length === y.length && x.every((v, i) => v === y[i]);
};

// Corrige une question fermée. Renvoie null pour une question ouverte (coach).
export function autoGrade(question, answer) {
  if (question.type === "qcm")
    return Array.isArray(answer) && answer.length > 0 && sameSet(answer, question.correct)
      ? question.points
      : 0;
  if (question.type === "unique" || question.type === "vrai_faux")
    return typeof answer === "string" && answer !== "" && answer === question.correct
      ? question.points
      : 0;
  return null;
}

function publicSubmission(sub, questions) {
  const corrected = sub.status === "corrigé";
  return {
    id: sub.id,
    attempt_number: sub.attempt_number ?? 1,
    submitted_at: sub.submitted_at ?? sub.created_date ?? "",
    status: sub.status ?? "à corriger",
    percent: sub.percent ?? 0,
    passed: Boolean(sub.passed),
    score: sub.score ?? 0,
    max_score: sub.max_score ?? 0,
    feedback: sub.feedback ?? "",
    corrected_at: sub.corrected_at ?? "",
    corrected_by: sub.corrected_by ?? "",
    text_answer: sub.text_answer ?? "",
    has_file: Boolean(sub.file_uri),
    answers: (sub.answers ?? []).map((a) => ({ questionId: a.questionId, answer: a.answer ?? "" })),
    correction: corrected
      ? questions.map((q) => {
          const given = (sub.answers ?? []).find((a) => a.questionId === q.id);
          return {
            questionId: q.id,
            prompt: q.prompt,
            type: q.type,
            points: q.points,
            answer: given?.answer ?? (q.type === "qcm" ? [] : ""),
            awarded: given?.awarded ?? 0,
            correct: q.type === "ouvert" ? "" : q.correct,
            explanation: q.explanation ?? "",
          };
        })
      : null,
  };
}

async function loadContext(context, data) {
  const b = context.getBase44();
  const service = b.asServiceRole;
  const academy = await getDefaultAcademy(service);
  const access = await requireAcademyMember(service, context.user, academy, { module: "formations" });
  const academyId = academy.id;
  const course = await service.entities.Course.get(data.courseId).catch(() => null);
  if (!course || course.academy_id !== academyId) throw new Error("Formation introuvable");
  const lesson = await service.entities.Lesson.get(data.lessonId).catch(() => null);
  if (!lesson || lesson.academy_id !== academyId || lesson.course_id !== course.id)
    throw new Error("Leçon introuvable");
  const email = context.user.email;
  const isStaff = isPlatformAdmin(context.user) || access.role !== "STUDENT";
  const enrollment =
    page(
      await service.entities.Enrollment.filter(
        scoped(academyId, { user_email: email, course_id: course.id }),
        { limit: 1 }
      )
    )[0] ?? null;
  const allowed =
    isStaff || Boolean(enrollment) || course.is_free === true || lesson.is_free_preview === true;
  if (!allowed) throw Object.assign(new Error("Accès refusé à cette leçon"), { status: 403 });
  return { b, service, academy, academyId, course, lesson, email, isStaff, enrollment, access };
}

async function buildState({ service, academyId, course, lesson, email }) {
  const quiz = lesson.quiz ?? {};
  const questions = normalizeQuestions(quiz);
  const submissions = page(
    await service.entities.QuizSubmission.filter(
      scoped(academyId, { user_email: email, lesson_id: lesson.id }),
      { limit: 100 }
    )
  ).sort((a, c) => String(a.created_date ?? "").localeCompare(String(c.created_date ?? "")));

  const attempts = Math.max(1, Number(quiz.attempts) || 1);
  const passingScore = passingScoreOf(quiz);
  const deadline = quiz.deadline ? String(quiz.deadline).slice(0, 10) : "";
  const deadlinePassed = deadline ? Date.now() > new Date(`${deadline}T23:59:59`).getTime() : false;
  const used = submissions.length;
  const last = submissions[used - 1] ?? null;
  const passedAlready = submissions.some((s) => s.passed === true);
  const pending = last?.status === "à corriger";
  const coachReturned =
    Boolean(last) &&
    last.status === "corrigé" &&
    !last.passed &&
    last.corrected_by &&
    last.corrected_by !== AUTO_CORRECTION;
  const attemptsLeft = Math.max(0, attempts - used);

  let blocked = "";
  if (passedAlready) blocked = "Évaluation déjà réussie.";
  else if (pending) blocked = "Votre copie est en attente de correction par le coach.";
  else if (deadlinePassed) blocked = "Le délai de remise est dépassé.";
  else if (attemptsLeft <= 0 && !coachReturned) blocked = "Nombre de tentatives autorisées atteint.";

  return {
    lessonId: lesson.id,
    lessonType: lesson.lesson_type ?? "quiz",
    hasQuestions: questions.length > 0,
    quiz: {
      passing_score: passingScore,
      attempts,
      deadline,
      correction_mode: quiz.correction_mode === "manuelle" ? "manuelle" : "auto",
      questions: questions.map(({ correct, explanation, ...q }) => q),
    },
    attemptsUsed: used,
    attemptsLeft: coachReturned ? Math.max(attemptsLeft, 1) : attemptsLeft,
    canAttempt: !blocked,
    blocked,
    submissions: submissions.map((s) => publicSubmission(s, questions)),
  };
}

export const getAssessmentState = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ courseId: z.string().min(1).max(80), lessonId: z.string().min(1).max(80) }))
  .handler(async ({ data, context }) => {
    const ctx = await loadContext(context, data);
    if (!ASSESSMENT_TYPES.includes(ctx.lesson.lesson_type))
      throw Object.assign(new Error("Cette leçon n'est pas une évaluation"), { status: 400 });
    return buildState(ctx);
  });

const answerSchema = z.union([z.string().max(5000), z.array(z.string().max(500)).max(30)]);

export const submitAssessment = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      courseId: z.string().min(1).max(80),
      lessonId: z.string().min(1).max(80),
      answers: z
        .array(z.object({ questionId: z.string().max(80), answer: answerSchema }))
        .max(100)
        .optional(),
      text_answer: z.string().max(8000).optional(),
      file_uri: z.string().max(500).optional(),
    })
  )
  .handler(async ({ data, context }) => {
    const ctx = await loadContext(context, data);
    const { b, service, academyId, course, lesson, email, enrollment, isStaff } = ctx;
    if (!ASSESSMENT_TYPES.includes(lesson.lesson_type))
      throw Object.assign(new Error("Cette leçon n'est pas une évaluation"), { status: 400 });

    const state = await buildState(ctx);
    if (!state.canAttempt)
      throw Object.assign(new Error(state.blocked || "Remise impossible"), { status: 400 });

    const quiz = lesson.quiz ?? {};
    const questions = normalizeQuestions(quiz);
    const correctionMode = quiz.correction_mode === "manuelle" ? "manuelle" : "auto";
    const text = String(data.text_answer ?? "").trim();
    const fileUri = String(data.file_uri ?? "").trim();

    if (questions.length === 0 && !text && !fileUri)
      throw Object.assign(new Error("Rédigez votre réponse avant de remettre le devoir."), {
        status: 400,
      });

    const given = new Map((data.answers ?? []).map((a) => [a.questionId, a.answer]));

    const answers = questions.map((q) => {
      const raw = given.get(q.id);
      let answer;
      if (q.type === "qcm") {
        answer = (Array.isArray(raw) ? raw : []).filter((v) => q.options.includes(v));
      } else if (q.type === "unique") {
        answer = typeof raw === "string" && q.options.includes(raw) ? raw : "";
      } else if (q.type === "vrai_faux") {
        answer = raw === "vrai" || raw === "faux" ? raw : "";
      } else {
        answer = typeof raw === "string" ? raw.trim() : "";
      }
      return { questionId: q.id, answer, awarded: autoGrade(q, answer) };
    });

    const maxScore = questions.reduce((s, q) => s + q.points, 0);
    const autoScore = answers.reduce((s, a) => s + (a.awarded ?? 0), 0);
    const needsManual =
      questions.length === 0 ||
      correctionMode === "manuelle" ||
      questions.some((q) => q.type === "ouvert");

    const percent = maxScore > 0 ? Math.round((autoScore / maxScore) * 100) : 0;
    const passed = !needsManual && questions.length > 0 && percent >= state.quiz.passing_score;

    const profile =
      page(
        await service.entities.StudentProfile.filter(
          scoped(academyId, { user_email: email }),
          { limit: 1 }
        )
      )[0] ?? null;
    const studentName = profile?.full_name ?? context.user.full_name ?? "";

    await b.entities.QuizSubmission.create({
      academy_id: academyId,
      course_id: course.id,
      course_title: course.title,
      lesson_id: lesson.id,
      lesson_title: lesson.title,
      lesson_type: lesson.lesson_type,
      user_email: email,
      student_name: studentName,
      answers,
      text_answer: text,
      file_uri: fileUri,
      correction_mode: correctionMode,
      status: needsManual ? "à corriger" : "corrigé",
      score: questions.length > 0 ? autoScore : 0,
      max_score: questions.length > 0 ? maxScore : 100,
      percent: needsManual ? 0 : percent,
      passed,
      feedback: "",
      attempt_number: state.attemptsUsed + 1,
      submitted_at: today(),
      corrected_at: needsManual ? "" : today(),
      corrected_by: needsManual ? "" : AUTO_CORRECTION,
    });

    // Leçon marquée terminée dès que le quiz est réussi ou le devoir remis.
    let progressPercent = null;
    if (passed || needsManual) {
      if (enrollment || course.is_free === true || isStaff) {
        const res = await recordLessonProgress({
          service,
          academyId,
          email,
          course,
          enrollment,
          studentName,
          lessonId: lesson.id,
          patch: { completed: true },
        });
        progressPercent = res.percent;
      }
    }

    return { state: await buildState(ctx), percent: progressPercent, autoPassed: passed };
  });
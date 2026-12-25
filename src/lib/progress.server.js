// Progression pédagogique partagée : enregistrement d'une leçon, recalcul de
// l'avancement de l'inscription et délivrance du certificat.
// Utilisé par l'espace étudiant et par la correction des évaluations.
// Toutes les lectures/écritures passent par le client à privilèges : les
// inscriptions créées après paiement n'ont pas de créateur côté utilisateur.
import { randomChars } from "@/lib/ticketing.server";

const page = (res) => (Array.isArray(res) ? res : res?.items ?? []);
const today = () => new Date().toISOString();
const scoped = (academyId, query = {}) => ({ ...query, academy_id: academyId });

export async function recordLessonProgress({
  service,
  academyId,
  email,
  course,
  enrollment,
  studentName,
  lessonId,
  patch = {},
}) {
  const existing = page(
    await service.entities.LessonProgress.filter(
      scoped(academyId, { user_email: email, lesson_id: lessonId }),
      { limit: 1 }
    )
  )[0];

  if (existing) {
    if (Object.keys(patch).length) await service.entities.LessonProgress.update(existing.id, patch);
  } else {
    await service.entities.LessonProgress.create({
      academy_id: academyId,
      user_email: email,
      course_id: course.id,
      lesson_id: lessonId,
      completed: patch.completed ?? false,
      notes: patch.notes ?? "",
      favorite: patch.favorite ?? false,
    });
  }

  const [lessonsRes, doneRes] = await Promise.all([
    service.entities.Lesson.filter(scoped(academyId, { course_id: course.id }), { limit: 200 }),
    service.entities.LessonProgress.filter(
      scoped(academyId, { user_email: email, course_id: course.id, completed: true }),
      { limit: 200 }
    ),
  ]);

  const lessonList = page(lessonsRes);
  const doneList = page(doneRes);
  const total = lessonList.length || 1;
  const percent = Math.min(100, Math.round((doneList.length / total) * 100));

  if (enrollment) {
    await service.entities.Enrollment.update(enrollment.id, {
      progress_percent: percent,
      last_lesson_id: lessonId,
      status: percent >= 100 ? "terminé" : "en cours",
      completed_date: percent >= 100 ? today() : undefined,
    });

    // Certificat délivré côté serveur uniquement, après vérification que
    // toutes les leçons de la formation sont terminées.
    const allDone =
      lessonList.length > 0 && lessonList.every((l) => doneList.some((p) => p.lesson_id === l.id));
    if (percent >= 100 && allDone && course.certificate_enabled !== false) {
      const certs = page(
        await service.entities.Certificate.filter(
          scoped(academyId, { user_email: email, course_id: course.id }),
          { limit: 1 }
        )
      );
      if (!certs.length) {
        await service.entities.Certificate.create({
          academy_id: academyId,
          user_email: email,
          student_name: studentName ?? "",
          course_id: course.id,
          course_title: course.title,
          issued_date: today(),
          code: `CERT-${randomChars(4)}-${randomChars(4)}`,
        });
      }
    }
  }

  return { percent };
}
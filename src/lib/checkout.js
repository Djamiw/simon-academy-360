// Paiement en ligne des formations payantes.
// Le montant est toujours calculé côté serveur à partir de la formation ;
// l'inscription n'est créée qu'après vérification du paiement auprès du
// prestataire (listPurchases) — jamais sur la foi d'un retour de navigateur.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { effectiveCoursePrice } from "@/lib/format";
import { getDefaultAcademy, isPlatformAdmin, requireAcademyMember } from "@/lib/tenant.server";

const page = (res) => (Array.isArray(res) ? res : res?.items ?? []);
const today = () => new Date().toISOString();
const scoped = (academyId, query = {}) => ({ ...query, academy_id: academyId });

async function checkoutContext(context) {
  const b = context.getBase44();
  const service = b.asServiceRole;
  const academy = await getDefaultAcademy(service);
  const access = await requireAcademyMember(service, context.user, academy, { module: "formations" });
  const isStaff = isPlatformAdmin(context.user) || access.role !== "STUDENT";
  return { b, service, academy, academyId: academy.id, isStaff };
}

async function loadPayableCourse(service, academyId, courseId, isStaff) {
  const course = await service.entities.Course.get(courseId).catch(() => null);
  if (!course || course.academy_id !== academyId || course.status === "archivée")
    throw Object.assign(new Error("Formation introuvable"), { status: 404 });
  if (!isStaff && course.published !== true)
    throw Object.assign(new Error("Formation introuvable"), { status: 404 });
  return course;
}

const findEnrollment = async (service, academyId, email, courseId) =>
  page(
    await service.entities.Enrollment.filter(
      scoped(academyId, { user_email: email, course_id: courseId }),
      { limit: 1 }
    )
  )[0] ?? null;

export const getCourseCheckout = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ courseId: z.string().min(1).max(80) }))
  .handler(async ({ data, context }) => {
    const { service, academy, academyId, isStaff } = await checkoutContext(context);
    const email = context.user.email;
    const course = await loadPayableCourse(service, academyId, data.courseId, isStaff);
    const enrollment = await findEnrollment(service, academyId, email, course.id);
    const pending = page(
      await service.entities.Payment.filter(
        scoped(academyId, {
          kind: "formation",
          related_id: course.id,
          payer_email: email,
          status: "en attente",
        }),
        { sort: "-created_date", limit: 1 }
      )
    )[0];

    return {
      course: {
        id: course.id,
        slug: course.slug ?? "",
        title: course.title,
        subtitle: course.subtitle ?? "",
        cover_url: course.cover_url ?? "",
        instructor: course.instructor || course.trainer || "",
        category: course.category ?? "",
        duration_hours: course.duration_hours ?? 0,
        modules_count: course.modules_count ?? 0,
      },
      isFree: course.is_free === true,
      enrolled: Boolean(enrollment),
      price: effectiveCoursePrice(course),
      originalPrice: Number(course.price_fcfa) || 0,
      currency: academy.currency || "FCFA",
      pending: pending ? { id: pending.id, amount_fcfa: pending.amount_fcfa ?? 0 } : null,
      buyer: { email, name: context.user.full_name || "" },
    };
  });

export const startCoursePayment = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ courseId: z.string().min(1).max(80) }))
  .handler(async ({ data, context }) => {
    const { service, academyId, isStaff } = await checkoutContext(context);
    const email = context.user.email;
    const course = await loadPayableCourse(service, academyId, data.courseId, isStaff);

    if (course.is_free === true) return { free: true };
    if (await findEnrollment(service, academyId, email, course.id)) return { enrolled: true };

    const price = Math.round(effectiveCoursePrice(course));
    if (!(price > 0))
      return { ok: false, message: "Le tarif de cette formation n'est pas configuré." };

    const profile =
      page(
        await service.entities.StudentProfile.filter(
          scoped(academyId, { user_email: email }),
          { limit: 1 }
        )
      )[0] ?? null;
    const studentName = profile?.full_name ?? context.user.full_name ?? "";

    const payment = await service.entities.Payment.create({
      academy_id: academyId,
      reference: `FORM-${Date.now().toString(36).toUpperCase()}`,
      kind: "formation",
      related_id: course.id,
      payer_name: studentName,
      payer_email: email,
      user_id: context.user.id,
      amount_fcfa: price,
      method: "Carte bancaire",
      status: "en attente",
      simulated: false,
      date: today(),
    });

    try {
      const checkout = await service.payments.createCheckout({
        items: [{ name: String(course.title).slice(0, 200), amount: price, quantity: 1 }],
        currency: "xof",
        success_path: `/formations/${course.id}/merci`,
        cancel_path: `/formations/${course.id}/paiement`,
        buyer: { email, first_name: String(studentName).split(" ")[0] || undefined },
        metadata: {
          payment_id: payment.id,
          course_id: course.id,
          academy_id: academyId,
          user_email: email,
        },
        presentation: "redirect",
        idempotency_key: `course-${payment.id}`,
      });
      if (!checkout?.redirect_url) {
        await service.entities.Payment.delete(payment.id).catch(() => null);
        return { ok: false, message: "Le paiement n'a pas pu être initié. Réessayez." };
      }
      await service.entities.Payment.update(payment.id, {
        checkout_id: checkout.checkout_id,
        reference: checkout.checkout_id,
      });
      return { ok: true, redirectUrl: checkout.redirect_url };
    } catch (error) {
      await service.entities.Payment.delete(payment.id).catch(() => null);
      const raw = String(error?.data?.message || error?.message || "");
      const notReady = /payment|provider|configur|unavailable|onboard|activat|not found/i.test(raw);
      return {
        ok: false,
        message: notReady
          ? "Le paiement en ligne n'est pas encore activé. Il le sera dès que le compte de paiement de l'académie sera connecté."
          : "Le paiement n'a pas pu être initié. Réessayez dans un instant.",
      };
    }
  });

export const confirmCoursePayment = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      courseId: z.string().min(1).max(80),
      checkoutId: z.string().max(200).optional(),
    })
  )
  .handler(async ({ data, context }) => {
    const { service, academyId, isStaff } = await checkoutContext(context);
    const email = context.user.email;
    const course = await loadPayableCourse(service, academyId, data.courseId, isStaff);

    const existing = await findEnrollment(service, academyId, email, course.id);
    if (existing) return { enrolled: true, enrollment: existing };
    if (course.is_free === true) return { enrolled: false, free: true };
    if (!data.checkoutId)
      return { enrolled: false, pending: true, message: "Aucune transaction à vérifier." };

    let purchase = null;
    try {
      const res = await service.payments.listPurchases({
        checkout_id: data.checkoutId,
        limit: 1,
      });
      purchase = res?.items?.[0] ?? null;
    } catch {
      return {
        enrolled: false,
        pending: true,
        message: "Vérification du paiement momentanément indisponible.",
      };
    }
    if (!purchase)
      return {
        enrolled: false,
        pending: true,
        message: "Aucun paiement confirmé n'a encore été enregistré pour cette transaction.",
      };
    if (purchase.status !== "paid")
      return {
        enrolled: false,
        pending: true,
        message: "Le paiement n'est pas encore confirmé par le prestataire.",
      };

    const meta = purchase.metadata ?? {};
    if (
      meta.course_id !== course.id ||
      String(meta.user_email ?? "").toLowerCase() !== String(email).toLowerCase()
    ) {
      return {
        enrolled: false,
        pending: false,
        message: "Ce paiement ne correspond pas à cette formation.",
      };
    }

    const payment = meta.payment_id
      ? await service.entities.Payment.get(meta.payment_id).catch(() => null)
      : null;
    if (
      !payment ||
      payment.academy_id !== academyId ||
      payment.related_id !== course.id ||
      String(payment.payer_email ?? "").toLowerCase() !== String(email).toLowerCase()
    ) {
      return { enrolled: false, pending: false, message: "Paiement non reconnu." };
    }
    if (purchase.currency && String(purchase.currency).toLowerCase() !== "xof") {
      return { enrolled: false, pending: false, message: "Devise du paiement non reconnue." };
    }
    if (Number(purchase.amount_total ?? -1) !== Number(payment.amount_fcfa)) {
      return {
        enrolled: false,
        pending: false,
        message: "Le montant réglé ne correspond pas au montant attendu.",
      };
    }

    await service.entities.Payment.update(payment.id, {
      status: "payé",
      checkout_id: data.checkoutId,
      date: today(),
    });

    const profile =
      page(
        await service.entities.StudentProfile.filter(
          scoped(academyId, { user_email: email }),
          { limit: 1 }
        )
      )[0] ?? null;

    const enrollment = await service.entities.Enrollment.create({
      academy_id: academyId,
      course_id: course.id,
      course_title: course.title,
      cover_url: course.cover_url ?? "",
      user_email: email,
      student_name: profile?.full_name ?? context.user.full_name ?? "",
      progress_percent: 0,
      status: "en cours",
      started_date: today(),
    });

    await service.entities.Course.update(course.id, {
      students_count: (Number(course.students_count) || 0) + 1,
    }).catch(() => null);

    return { enrolled: true, enrollment };
  });
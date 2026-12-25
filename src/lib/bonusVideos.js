// Vidéos bonus : espace réservé aux étudiants inscrits à une formation payante.
// L'accès est toujours vérifié côté serveur ; les fichiers privés sont servis
// par liens signés temporaires.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { getDefaultAcademy, isPlatformAdmin, requireAcademyMember } from "@/lib/tenant.server";

const page = (res) => (Array.isArray(res) ? res : res?.items ?? []);
const scoped = (academyId, query = {}) => ({ ...query, academy_id: academyId });
const BONUS_KINDS = ["video", "replay"];

async function studentContext(context) {
  const service = context.getBase44().asServiceRole;
  const academy = await getDefaultAcademy(service);
  const access = await requireAcademyMember(service, context.user, academy, { module: "formations" });
  const isStaff = isPlatformAdmin(context.user) || access.role !== "STUDENT";
  return { service, academyId: academy.id, email: context.user.email, isStaff };
}

// Droit d'accès : inscription à au moins une formation payante de l'académie.
async function paidAccess(service, academyId, email, isStaff) {
  if (isStaff) return { hasAccess: true, paidCourses: [] };
  const enrollments = page(
    await service.entities.Enrollment.filter(scoped(academyId, { user_email: email }), { limit: 60 })
  );
  if (!enrollments.length) return { hasAccess: false, paidCourses: [] };
  const courses = page(
    await service.entities.Course.filter(scoped(academyId), { limit: 200 })
  );
  const byId = Object.fromEntries(courses.map((c) => [c.id, c]));
  const paid = enrollments.map((e) => byId[e.course_id]).filter((c) => c && c.is_free !== true);
  return { hasAccess: paid.length > 0, paidCourses: paid.map((c) => c.title) };
}

export const getStudentBonusVideos = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { service, academyId, email, isStaff } = await studentContext(context);
    const access = await paidAccess(service, academyId, email, isStaff);
    if (!access.hasAccess) return { hasAccess: false, videos: [], paidCourses: [] };

    const resources = page(
      await service.entities.StudioResource.filter(
        scoped(academyId, { is_bonus_video: true }),
        { sort: "-created_date", limit: 100 }
      )
    ).filter((r) => BONUS_KINDS.includes(r.kind) && (r.file_uri || r.external_url));

    return {
      hasAccess: true,
      paidCourses: access.paidCourses,
      videos: resources.map((r) => ({
        id: r.id,
        title: r.title,
        description: r.description ?? "",
        duration_min: r.duration_min ?? 0,
        kind: r.kind,
        created_date: r.created_date ?? "",
      })),
    };
  });

export const getBonusVideoUrl = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(80) }))
  .handler(async ({ data, context }) => {
    const { service, academyId, email, isStaff } = await studentContext(context);
    const access = await paidAccess(service, academyId, email, isStaff);
    if (!access.hasAccess)
      throw Object.assign(new Error("Réservé aux étudiants d'une formation payante"), { status: 403 });

    const resource = await service.entities.StudioResource.get(data.id).catch(() => null);
    if (
      !resource ||
      resource.academy_id !== academyId ||
      !resource.is_bonus_video ||
      !BONUS_KINDS.includes(resource.kind)
    )
      throw Object.assign(new Error("Vidéo introuvable"), { status: 404 });

    if (!resource.file_uri) return { url: resource.external_url ?? "" };
    const signed = await service.integrations.Core.CreateFileSignedUrl({
      file_uri: resource.file_uri,
      expires_in: 900,
    });
    return { url: signed?.signed_url ?? "" };
  });
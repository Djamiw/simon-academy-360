import { requireAcademyMember, resolveCoachAcademy } from "@/lib/tenant.server";

// Contexte du studio : académie résolue côté serveur (adhésion du coach, sinon
// académie par défaut pour le propriétaire), permission et module vérifiés.
export async function studioContext(context, { permission = "courses.manage" } = {}) {
  const service = context.getBase44().asServiceRole;
  const academy = await resolveCoachAcademy(service, context.user);
  const access = await requireAcademyMember(service, context.user, academy, {
    permission,
    module: "formations",
  });
  return { service, academy, ...access };
}
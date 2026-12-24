import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { AuthGateError, requireSignedIn } from "@/components/auth/AuthGate";
import SuperAdminShell from "@/components/superadmin/SuperAdminShell";
import { getSuperAdminContext } from "@/lib/superAdmin";

// Coque de l'espace super administrateur (MentorIA). L'accès est vérifié
// côté serveur : rôle plateforme + e-mail propriétaire. Le rôle ACADEMY_OWNER
// d'une académie n'ouvre jamais cet espace.
export const Route = createFileRoute("/super-admin")({
  ssr: false,
  beforeLoad: async (args) => {
    const { user } = await requireSignedIn(args);
    const ctx = await getSuperAdminContext();
    if (!ctx.allowed && !ctx.needsClaim) {
      throw redirect({ to: "/super-admin/acces-refuse" });
    }
    if (ctx.needsClaim && args.location.pathname !== "/super-admin") {
      throw redirect({ to: "/super-admin" });
    }
    return { sa: ctx, user };
  },
  errorComponent: AuthGateError,
  component: SuperAdminLayout,
});

function SuperAdminLayout() {
  const { sa } = Route.useRouteContext();
  return (
    <SuperAdminShell
      companyName={sa.companyName}
      user={{ name: sa.user.full_name || sa.user.email, role: "Propriétaire" }}
    >
      <Outlet />
    </SuperAdminShell>
  );
}
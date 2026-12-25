import { createFileRoute, Outlet } from "@tanstack/react-router";
import { AuthGateError, requireSignedIn } from "@/components/auth/AuthGate";
import AppShell from "@/components/app/AppShell";
import { coachNav, studentNav } from "@/components/app/navConfig";
import { getMyWorkspace } from "@/lib/studio";

export const Route = createFileRoute("/_authed")({
  ssr: false,
  beforeLoad: requireSignedIn,
  loader: async () => getMyWorkspace(),
  errorComponent: AuthGateError,
  component: AuthedLayout,
});

function AuthedLayout() {
  const { user } = Route.useRouteContext();
  const workspace = Route.useLoaderData();
  const isCoach = workspace?.isCoach || user?.role === "admin";

  return (
    <AppShell
      nav={isCoach ? coachNav() : studentNav()}
      brand={
        workspace?.academy
          ? { name: workspace.academy.name, accent: "" }
          : undefined
      }
      user={{
        name: user?.full_name || "Membre",
        role: isCoach ? workspace?.roleLabel || "Coach principal" : "Étudiant",
      }}
    >
      <Outlet />
    </AppShell>
  );
}
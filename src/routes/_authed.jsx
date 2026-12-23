import { createFileRoute, Outlet } from "@tanstack/react-router";
import { AuthGateError, requireSignedIn } from "@/components/auth/AuthGate";
import AppShell from "@/components/app/AppShell";
import { coachNav, studentNav } from "@/components/app/navConfig";

export const Route = createFileRoute("/_authed")({
  ssr: false,
  beforeLoad: requireSignedIn,
  errorComponent: AuthGateError,
  component: AuthedLayout,
});

function AuthedLayout() {
  const { user } = Route.useRouteContext();
  const isCoach = user?.role === "admin";

  return (
    <AppShell
      nav={isCoach ? coachNav() : studentNav()}
      user={{
        name: user?.full_name || "Membre",
        role: isCoach ? "Coach principal" : "Étudiant",
      }}
    >
      <Outlet />
    </AppShell>
  );
}
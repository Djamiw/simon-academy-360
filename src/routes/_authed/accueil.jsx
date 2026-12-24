import { createFileRoute, redirect } from "@tanstack/react-router";
import StudentHome from "@/components/student/StudentHome";
import { getStudentSpace } from "@/lib/studentSpace";

export const Route = createFileRoute("/_authed/accueil")({
  loader: async () => {
    const data = await getStudentSpace();
    if (!data.profile || !data.profile.onboarding_complete) {
      throw redirect({ to: "/rejoindre" });
    }
    return data;
  },
  component: StudentDashboard,
  head: () => ({ meta: [{ title: "Mon accueil — Simon Academy 360°" }] }),
});

function StudentDashboard() {
  const data = Route.useLoaderData();
  return <StudentHome data={data} />;
}
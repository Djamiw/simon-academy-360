import { createFileRoute, Link } from "@tanstack/react-router";
import StudentHome from "@/components/student/StudentHome";
import { getStudentSpace } from "@/lib/studentSpace";

export const Route = createFileRoute("/_authed/accueil")({
  loader: async () => getStudentSpace(),
  component: StudentDashboard,
  head: () => ({ meta: [{ title: "Mon accueil — Simon Academy 360°" }] }),
});

function StudentDashboard() {
  const data = Route.useLoaderData();

  if (!data.profile) {
    return (
      <div className="mx-auto max-w-2xl px-5 py-24 text-center">
        <h1 className="font-display text-3xl text-ivory">Bienvenue dans l'académie</h1>
        <p className="mt-3 text-[14px] text-mist/60">
          Il reste une étape : dites-nous où vous en êtes pour recevoir un parcours personnalisé.
        </p>
        <Link
          to="/rejoindre"
          className="mt-7 inline-block rounded-full bg-gold px-6 py-3 text-[13px] font-semibold text-forest-950"
        >
          Faire mon diagnostic
        </Link>
      </div>
    );
  }

  return <StudentHome data={data} />;
}
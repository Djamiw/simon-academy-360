import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { getStudioCourse } from "@/lib/studio";
import CourseWizard from "@/components/studio/CourseWizard";

export const Route = createFileRoute("/_authed/studio/formations/$courseId_/parametres")({
  loader: async ({ params }) => getStudioCourse({ data: { courseId: params.courseId } }),
  component: CourseSettings,
  head: () => ({ meta: [{ title: "Paramètres de la formation — Studio pédagogique" }] }),
});

function CourseSettings() {
  const { course, modules, lessons, currency } = Route.useLoaderData();
  return (
    <div>
      <Link
        to="/studio/formations/$courseId"
        params={{ courseId: course.id }}
        preload={false}
        className="inline-flex items-center gap-1.5 text-[11.5px] text-mist/45 hover:text-ivory"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Retour au programme
      </Link>
      <h2 className="mt-3 font-display text-xl text-ivory">{course.title}</h2>
      <p className="mt-1 text-[12px] text-mist/45">Paramètres, tarification et publication de la formation.</p>
      <div className="mt-4">
        <CourseWizard
          mode="edit"
          initialCourse={course}
          initialCounts={{
            modules: modules.filter((m) => !m.archived).length,
            lessons: lessons.filter((l) => !l.archived).length,
          }}
          currency={currency}
        />
      </div>
    </div>
  );
}
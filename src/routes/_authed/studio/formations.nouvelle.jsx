import { createFileRoute } from "@tanstack/react-router";
import { getMyWorkspace } from "@/lib/studio";
import CourseWizard from "@/components/studio/CourseWizard";

export const Route = createFileRoute("/_authed/studio/formations/nouvelle")({
  loader: async () => getMyWorkspace(),
  component: NewCourse,
  head: () => ({ meta: [{ title: "Créer une formation — Studio pédagogique" }] }),
});

function NewCourse() {
  const workspace = Route.useLoaderData();
  return (
    <div>
      <p className="mb-4 text-[12.5px] leading-relaxed text-mist/50">
        Un assistant en 6 étapes : identité, objectifs, modalités, programme, tarification puis publication.
        Votre travail est enregistré automatiquement en brouillon.
      </p>
      <CourseWizard mode="create" currency={workspace.academy?.currency ?? "FCFA"} />
    </div>
  );
}
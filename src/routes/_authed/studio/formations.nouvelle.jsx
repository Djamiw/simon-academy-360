import { createFileRoute, Link } from "@tanstack/react-router";
import { Sparkles } from "lucide-react";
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
      <div className="mb-4 grid gap-2 sm:grid-cols-2">
        <div className="rounded-2xl border border-gold/50 bg-gold/[0.08] p-3.5">
          <p className="text-[12.5px] font-semibold text-ivory">Créer manuellement</p>
          <p className="mt-0.5 text-[11px] text-mist/55">
            Assistant en 6 étapes : vous rédigez modules et leçons.
          </p>
        </div>
        <Link
          to="/studio/transformation-ia"
          preload={false}
          className="rounded-2xl border border-white/10 bg-forest-900/40 p-3.5 transition-colors hover:border-gold/30"
        >
          <p className="flex items-center gap-1.5 text-[12.5px] font-semibold text-ivory">
            <Sparkles className="h-3.5 w-3.5 text-gold" /> Créer avec l'IA
          </p>
          <p className="mt-0.5 text-[11px] text-mist/50">
            À partir d'un document, d'un texte ou d'une idée, avec validation humaine.
          </p>
        </Link>
      </div>
      <p className="mb-4 text-[12.5px] leading-relaxed text-mist/50">
        Un assistant en 6 étapes : identité, objectifs, modalités, programme, tarification puis publication.
        Votre travail est enregistré automatiquement en brouillon.
      </p>
      <CourseWizard mode="create" currency={workspace.academy?.currency ?? "FCFA"} />
    </div>
  );
}
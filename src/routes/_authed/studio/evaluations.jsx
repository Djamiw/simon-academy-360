import { createFileRoute, Link } from "@tanstack/react-router";
import { ListChecks, Pencil } from "lucide-react";
import { listStudioAssessments } from "@/lib/studio";
import { LESSON_TYPE_META } from "@/components/studio/lessonTypes";

export const Route = createFileRoute("/_authed/studio/evaluations")({
  loader: async () => listStudioAssessments(),
  component: StudioAssessments,
  head: () => ({ meta: [{ title: "Exercices et évaluations — Studio pédagogique" }] }),
});

function StudioAssessments() {
  const { assessments } = Route.useLoaderData();

  return (
    <div>
      <div className="rounded-2xl border border-white/10 bg-forest-900/50 p-5">
        <p className="text-[12.5px] leading-relaxed text-mist/60">
          Créez des quiz, exercices et études de cas depuis l'éditeur de leçons d'une formation
          (type de leçon « Quiz », « Exercice » ou « Étude de cas »). Vous y définissez les questions,
          les bonnes réponses, les explications, le barème, le seuil de réussite et les tentatives.
        </p>
        <p className="mt-2 text-[11.5px] text-mist/40">
          La passation par les étudiants et la correction des devoirs seront activées à l'étape suivante.
        </p>
      </div>

      {assessments.length === 0 ? (
        <div className="mt-6 rounded-3xl border border-dashed border-white/15 p-12 text-center">
          <ListChecks className="mx-auto h-6 w-6 text-gold/60" />
          <p className="mt-4 font-display text-lg text-ivory">Aucune évaluation pour l'instant</p>
          <p className="mx-auto mt-2 max-w-md text-[12.5px] leading-relaxed text-mist/50">
            Ouvrez une formation, ajoutez une leçon et choisissez le type « Quiz » ou « Exercice ».
          </p>
          <Link
            to="/studio/formations"
            preload={false}
            className="mt-5 inline-block rounded-full bg-gold px-5 py-2.5 text-[12.5px] font-semibold text-forest-950"
          >
            Ouvrir mes formations
          </Link>
        </div>
      ) : (
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {assessments.map((a) => {
            const meta = LESSON_TYPE_META[a.lesson_type] ?? LESSON_TYPE_META.quiz;
            const Icon = meta.icon;
            return (
              <div key={a.id} className="rounded-2xl border border-white/10 bg-forest-900/50 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-[10.5px] uppercase tracking-[0.14em] text-gold/70">
                    <Icon className="h-3.5 w-3.5" /> {meta.label}
                  </span>
                  {a.archived && <span className="text-[10px] text-mist/35">archivé</span>}
                </div>
                <p className="mt-2 font-display text-[15px] leading-snug text-ivory">{a.title}</p>
                <p className="mt-1 truncate text-[11px] text-mist/45">
                  {a.courseTitle}
                  {a.moduleTitle ? ` · ${a.moduleTitle}` : ""}
                </p>
                <div className="mt-3 flex flex-wrap gap-2 text-[10.5px] text-mist/50">
                  <span className="rounded-full border border-white/10 px-2.5 py-0.5">{a.questions} question(s)</span>
                  <span className="rounded-full border border-white/10 px-2.5 py-0.5">Seuil {a.passing_score} %</span>
                  <span className="rounded-full border border-white/10 px-2.5 py-0.5">{a.attempts} tentative(s)</span>
                </div>
                <Link
                  to="/studio/formations/$courseId"
                  params={{ courseId: a.courseId }}
                  preload={false}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-gold/15 px-3 py-1.5 text-[11px] font-medium text-gold"
                >
                  <Pencil className="h-3 w-3" /> Modifier dans le programme
                </Link>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
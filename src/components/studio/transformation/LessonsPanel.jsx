import { BookOpen, CheckCircle2, ListChecks, Loader2, Sparkles } from "lucide-react";

export default function LessonsPanel({ record, busy, onGenerateLesson, onGenerateQuiz, onGenerateAll }) {
  const proposal = record.proposal;
  if (!proposal) {
    return (
      <div className="rounded-2xl border border-dashed border-white/15 p-8 text-center">
        <BookOpen className="mx-auto h-6 w-6 text-gold/60" />
        <p className="mt-3 font-display text-[17px] text-ivory">Aucun programme pour l'instant</p>
        <p className="mx-auto mt-1.5 max-w-md text-[12px] leading-relaxed text-mist/50">
          Proposez d'abord un programme dans l'onglet « Programme », relisez-le, puis validez-le.
        </p>
      </div>
    );
  }

  const validated = Boolean(record.program_validated);
  const modules = proposal.modules ?? [];
  const entries = modules.flatMap((m, mi) =>
    (m.lessons ?? []).map((l, li) => ({ m, mi, l, li }))
  );
  const contentLessons = entries.filter((e) => e.l.lesson_type !== "quiz");
  const done = contentLessons.filter((e) => e.l.generated).length;
  const pending = contentLessons.length - done;

  const generateAll = () => {
    if (!pending) return;
    if (
      !window.confirm(
        `Générer les ${pending} leçon(s) restantes avec l'IA ? Cela consomme ${pending} appel(s) IA.`
      )
    )
      return;
    onGenerateAll();
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-white/10 bg-forest-900/50 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-gold/70">
            <BookOpen className="h-3.5 w-3.5" /> Phase 3 — Génération des leçons
          </p>
          <span className="text-[10.5px] text-mist/45">
            {done} / {contentLessons.length} leçon(s) générée(s)
          </span>
        </div>
        <p className="mt-1.5 max-w-2xl text-[12px] leading-relaxed text-mist/50">
          Chaque leçon est produite à la demande (1 appel IA) pour maîtriser les coûts. Vous pouvez
          générer une leçon, un module ou tout le programme, puis modifier chaque contenu.
        </p>
        {!validated ? (
          <p className="mt-3 rounded-xl border border-amber-400/25 bg-amber-400/[0.06] p-3 text-[11.5px] text-amber-200/85">
            Validez d'abord le programme dans l'onglet « Programme » pour débloquer la génération.
          </p>
        ) : (
          <button
            onClick={generateAll}
            disabled={!pending || busy === "all"}
            className="mt-3 inline-flex items-center gap-2 rounded-full bg-gold px-4 py-2 text-[12px] font-semibold text-forest-950 disabled:opacity-40"
          >
            {busy === "all" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            {busy === "all" ? "Génération en cours…" : `Générer les leçons restantes (${pending})`}
          </button>
        )}
      </div>

      {modules.map((module, mi) => (
        <div key={module.id || mi} className="rounded-2xl border border-white/10 bg-forest-900/40 p-4">
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-gold/70">
            Module {mi + 1} — {module.title}
          </p>
          <div className="mt-2.5 space-y-2">
            {(module.lessons ?? []).map((lesson, li) => {
              const isQuiz = lesson.lesson_type === "quiz";
              const busyGen = busy === `lesson:${mi}:${li}`;
              const busyQuiz = busy === `quiz:${mi}:${li}`;
              return (
                <div key={lesson.id || li} className="rounded-xl border border-white/10 bg-forest-950/40 p-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[12.5px] font-medium text-ivory">{lesson.title}</p>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-mist/50">
                        {lesson.objective || (isQuiz ? "Évaluation de la leçon" : "")}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      {isQuiz ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-violet-400/40 bg-violet-400/10 px-2.5 py-1 text-[10.5px] text-violet-200">
                          <ListChecks className="h-3 w-3" /> {lesson.quiz?.questions?.length ?? 0} question(s)
                        </span>
                      ) : lesson.generated ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-400/10 px-2.5 py-1 text-[10.5px] text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" /> Généré
                        </span>
                      ) : (
                        <button
                          onClick={() => onGenerateLesson(mi, li)}
                          disabled={!validated || busyGen}
                          className="inline-flex items-center gap-1 rounded-full border border-gold/40 px-2.5 py-1 text-[10.5px] text-gold hover:bg-gold/10 disabled:opacity-40"
                        >
                          {busyGen ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
                          {busyGen ? "Génération…" : "Générer"}
                        </button>
                      )}
                      {lesson.generated && !isQuiz && (
                        <button
                          onClick={() => onGenerateQuiz(mi, li)}
                          disabled={!validated || busyQuiz}
                          title="Générer un quiz pour cette leçon (1 appel IA)"
                          className="inline-flex items-center gap-1 rounded-full border border-violet-400/35 px-2.5 py-1 text-[10.5px] text-violet-200 hover:bg-violet-400/10 disabled:opacity-40"
                        >
                          {busyQuiz ? <Loader2 className="h-3 w-3 animate-spin" /> : <ListChecks className="h-3 w-3" />}
                          {busyQuiz ? "Quiz…" : "Quiz"}
                        </button>
                      )}
                    </div>
                  </div>
                  {lesson.generated && !isQuiz && lesson.content && (
                    <details className="mt-2">
                      <summary className="cursor-pointer text-[10.5px] text-mist/45 hover:text-gold">
                        Voir le contenu généré
                      </summary>
                      <pre className="mt-2 max-h-80 overflow-auto whitespace-pre-wrap rounded-lg border border-white/10 bg-forest-900/60 p-3 text-[11.5px] leading-relaxed text-mist/75">
                        {lesson.content}
                      </pre>
                    </details>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
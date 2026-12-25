import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { CalendarClock, ListChecks, Loader2, RotateCcw } from "lucide-react";
import { getAssessmentState } from "@/lib/assessments";
import QuizForm from "@/components/student/QuizForm";
import HomeworkForm from "@/components/student/HomeworkForm";
import CorrectionView from "@/components/student/CorrectionView";

// Évaluation d'une leçon dans l'espace étudiant : quiz ou devoir à rendre.
export default function AssessmentPanel({ courseId, lessonId, onCompleted }) {
  const load = useServerFn(getAssessmentState);
  const [state, setState] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [active, setActive] = useState(false);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError("");
    setActive(false);
    setState(null);
    load({ data: { courseId, lessonId } })
      .then((res) => alive && setState(res))
      .catch((e) => alive && setError(e?.message ?? "Évaluation indisponible"))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [courseId, lessonId]);

  const handleSubmitted = (res) => {
    setState(res.state);
    setActive(false);
    if (res.percent != null) onCompleted?.(lessonId, res.percent);
  };

  if (loading) {
    return (
      <div className="mt-4 flex items-center gap-2 rounded-2xl border border-white/10 bg-forest-900/40 px-4 py-4 text-[12px] text-mist/50">
        <Loader2 className="h-3.5 w-3.5 animate-spin" /> Chargement de l'évaluation…
      </div>
    );
  }
  if (error) {
    return (
      <div className="mt-4 rounded-2xl border border-red-400/25 bg-red-500/[0.06] px-4 py-3 text-[12px] text-red-200">
        {error}
      </div>
    );
  }
  if (!state) return null;

  const last = state.submissions[state.submissions.length - 1] ?? null;
  const history = [...state.submissions].reverse();

  return (
    <div className="mt-4 rounded-2xl border border-gold/25 bg-gold/[0.04] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-[12px] font-semibold text-ivory">
          <ListChecks className="h-4 w-4 text-gold" />
          {state.hasQuestions ? "Quiz de la leçon" : "Devoir à rendre"}
        </p>
        <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] text-mist/55">
          {state.hasQuestions && (
            <span className="rounded-full border border-white/10 px-2.5 py-0.5">
              {state.quiz.questions.length} question(s) · seuil {state.quiz.passing_score} %
            </span>
          )}
          <span className="rounded-full border border-white/10 px-2.5 py-0.5">
            Tentatives : {state.attemptsUsed}/{state.quiz.attempts}
          </span>
          {state.quiz.deadline && (
            <span className="flex items-center gap-1 rounded-full border border-white/10 px-2.5 py-0.5">
              <CalendarClock className="h-3 w-3" /> Avant le {state.quiz.deadline}
            </span>
          )}
        </div>
      </div>

      {active ? (
        state.hasQuestions ? (
          <QuizForm
            state={state}
            courseId={courseId}
            lessonId={lessonId}
            onSubmitted={handleSubmitted}
            onCancel={() => setActive(false)}
          />
        ) : (
          <HomeworkForm
            courseId={courseId}
            lessonId={lessonId}
            onSubmitted={handleSubmitted}
            onCancel={() => setActive(false)}
          />
        )
      ) : (
        <>
          <div className="mt-3 space-y-2.5">
            {history.map((sub) => (
              <CorrectionView key={sub.id} submission={sub} questions={state.quiz.questions} />
            ))}
          </div>

          {state.canAttempt ? (
            <button
              onClick={() => setActive(true)}
              className="mt-4 inline-flex items-center gap-2 rounded-full bg-gold px-5 py-2.5 text-[12.5px] font-semibold text-forest-950"
            >
              {last && <RotateCcw className="h-3.5 w-3.5" />}
              {last
                ? "Nouvelle tentative"
                : state.hasQuestions
                  ? "Commencer le quiz"
                  : "Rédiger mon devoir"}
            </button>
          ) : (
            state.blocked && <p className="mt-3 text-[11.5px] text-mist/45">{state.blocked}</p>
          )}
        </>
      )}
    </div>
  );
}
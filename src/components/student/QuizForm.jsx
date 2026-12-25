import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Send } from "lucide-react";
import { submitAssessment } from "@/lib/assessments";
import { cn } from "@/lib/utils";

// Passation d'un quiz : questions fermées et ouvertes, remise côté serveur.
export default function QuizForm({ state, courseId, lessonId, onSubmitted, onCancel }) {
  const submit = useServerFn(submitAssessment);
  const [answers, setAnswers] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const questions = state.quiz.questions;

  const setAnswer = (id, value) => setAnswers((prev) => ({ ...prev, [id]: value }));
  const toggleQcm = (id, opt) =>
    setAnswers((prev) => {
      const cur = Array.isArray(prev[id]) ? prev[id] : [];
      return { ...prev, [id]: cur.includes(opt) ? cur.filter((o) => o !== opt) : [...cur, opt] };
    });

  const send = async () => {
    setError("");
    const missing = questions.some((q) => {
      const a = answers[q.id];
      return Array.isArray(a) ? a.length === 0 : !String(a ?? "").trim();
    });
    if (missing) {
      setError("Répondez à toutes les questions avant de remettre votre copie.");
      return;
    }
    setBusy(true);
    try {
      const res = await submit({
        data: {
          courseId,
          lessonId,
          answers: questions.map((q) => ({
            questionId: q.id,
            answer: q.type === "qcm" ? answers[q.id] ?? [] : String(answers[q.id] ?? ""),
          })),
        },
      });
      onSubmitted(res);
    } catch (e) {
      setError(e?.message ?? "Remise impossible. Réessayez.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-3 space-y-3">
      {questions.map((q, idx) => (
        <div key={q.id} className="rounded-xl border border-white/10 bg-forest-950/50 p-4">
          <div className="flex items-start justify-between gap-2">
            <p className="text-[12.5px] font-semibold leading-relaxed text-ivory">
              {idx + 1}. {q.prompt}
            </p>
            <span className="shrink-0 font-data text-[10.5px] text-gold/70">{q.points} pt</span>
          </div>

          {q.type === "qcm" && (
            <div className="mt-3 space-y-1.5">
              <p className="text-[10px] uppercase tracking-[0.14em] text-mist/40">
                Plusieurs réponses possibles
              </p>
              {q.options.map((opt) => {
                const checked = (answers[q.id] ?? []).includes(opt);
                return (
                  <label
                    key={opt}
                    className={cn(
                      "flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-[12.5px]",
                      checked
                        ? "border-gold/50 bg-gold/[0.08] text-ivory"
                        : "border-white/10 text-mist/70"
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleQcm(q.id, opt)}
                      className="accent-gold"
                    />
                    {opt}
                  </label>
                );
              })}
            </div>
          )}

          {q.type === "unique" && (
            <div className="mt-3 space-y-1.5">
              {q.options.map((opt) => {
                const checked = answers[q.id] === opt;
                return (
                  <label
                    key={opt}
                    className={cn(
                      "flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-[12.5px]",
                      checked
                        ? "border-gold/50 bg-gold/[0.08] text-ivory"
                        : "border-white/10 text-mist/70"
                    )}
                  >
                    <input
                      type="radio"
                      name={`q-${q.id}`}
                      checked={checked}
                      onChange={() => setAnswer(q.id, opt)}
                      className="accent-gold"
                    />
                    {opt}
                  </label>
                );
              })}
            </div>
          )}

          {q.type === "vrai_faux" && (
            <div className="mt-3 flex gap-2">
              {["vrai", "faux"].map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setAnswer(q.id, v)}
                  className={cn(
                    "flex-1 rounded-lg border py-2 text-[12.5px] transition-colors",
                    answers[q.id] === v
                      ? "border-gold bg-gold/10 text-gold"
                      : "border-white/10 text-mist/60"
                  )}
                >
                  {v === "vrai" ? "Vrai" : "Faux"}
                </button>
              ))}
            </div>
          )}

          {q.type === "ouvert" && (
            <textarea
              value={answers[q.id] ?? ""}
              onChange={(e) => setAnswer(q.id, e.target.value)}
              rows={4}
              placeholder="Rédigez votre réponse…"
              className="mt-3 w-full resize-y rounded-xl border border-white/15 bg-forest-950/60 p-3 text-[12.5px] text-ivory placeholder:text-mist/30 focus:border-gold/50 focus:outline-none"
            />
          )}
        </div>
      ))}

      {error && <p className="text-[12px] text-red-300">{error}</p>}

      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={send}
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-full bg-gold px-5 py-2.5 text-[12.5px] font-semibold text-forest-950 disabled:opacity-50"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
          Remettre ma copie
        </button>
        <button
          onClick={onCancel}
          className="rounded-full border border-white/15 px-4 py-2 text-[12px] text-mist/60"
        >
          Annuler
        </button>
      </div>
    </div>
  );
}
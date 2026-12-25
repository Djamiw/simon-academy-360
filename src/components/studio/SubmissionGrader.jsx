import { useState } from "react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Paperclip, X } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { gradeStudioSubmission, getStudioSubmissionFileUrl } from "@/lib/studioAssessments";
import { cn } from "@/lib/utils";
import { shortDate } from "@/lib/format";

const formatAnswer = (question, answer) => {
  if (question?.type === "qcm")
    return Array.isArray(answer) && answer.length ? answer.join(" · ") : "Aucune réponse";
  if (question?.type === "vrai_faux")
    return answer === "vrai" ? "Vrai" : answer === "faux" ? "Faux" : "Aucune réponse";
  return String(answer ?? "").trim() || "Aucune réponse";
};

// Correction d'une copie par le coach : points par question ou note /100,
// retour écrit, puis validation (la leçon est marquée terminée si réussie).
export default function SubmissionGrader({ submission, onClose, onSaved }) {
  const save = useServerFn(gradeStudioSubmission);
  const fileUrl = useServerFn(getStudioSubmissionFileUrl);
  const [grades, setGrades] = useState(() =>
    Object.fromEntries(
      submission.questions.map((q) => {
        const prev = submission.answers.find((a) => a.questionId === q.id);
        return [q.id, prev?.awarded ?? ""];
      })
    )
  );
  const [percent, setPercent] = useState(submission.questions.length ? "" : submission.percent ?? 0);
  const [feedback, setFeedback] = useState(submission.feedback ?? "");
  const [busy, setBusy] = useState(false);
  const [opening, setOpening] = useState(false);

  const hasQuestions = submission.questions.length > 0;
  const maxScore = submission.questions.reduce((s, q) => s + q.points, 0);
  const score = submission.questions.reduce(
    (s, q) => s + Math.min(q.points, Math.max(0, Number(grades[q.id]) || 0)),
    0
  );
  const preview = hasQuestions ? (maxScore > 0 ? Math.round((score / maxScore) * 100) : 0) : Number(percent) || 0;
  const willPass = preview >= submission.passing_score;

  const openFile = async () => {
    setOpening(true);
    try {
      const res = await fileUrl({ data: { id: submission.id } });
      if (res?.url) window.open(res.url, "_blank", "noopener,noreferrer");
    } catch {
      toast.error("Pièce jointe indisponible");
    } finally {
      setOpening(false);
    }
  };

  const submit = async () => {
    setBusy(true);
    try {
      await save({
        data: {
          id: submission.id,
          feedback,
          ...(hasQuestions
            ? {
                grades: submission.questions.map((q) => ({
                  questionId: q.id,
                  points: Math.min(q.points, Math.max(0, Number(grades[q.id]) || 0)),
                })),
              }
            : { percent: Math.max(0, Math.min(100, Number(percent) || 0)) }),
        },
      });
      toast.success(willPass ? "Copie corrigée — leçon validée" : "Copie corrigée");
      onSaved?.();
      onClose();
    } catch (e) {
      toast.error(e?.message ?? "Enregistrement impossible");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92vh] max-w-2xl overflow-y-auto border-white/10 bg-forest-900 p-0 text-ivory">
        <DialogHeader className="sticky top-0 z-10 border-b border-white/10 bg-forest-900/95 px-5 py-4 backdrop-blur">
          <div className="flex items-center justify-between gap-3">
            <div>
              <DialogTitle className="font-display text-lg text-ivory">
                {submission.lessonTitle || "Copie de l'étudiant"}
              </DialogTitle>
              <p className="mt-0.5 text-[11px] text-mist/45">
                {submission.name} · {submission.courseTitle} · remise le {shortDate(submission.submitted_at)}
              </p>
            </div>
            <button onClick={onClose} className="rounded-full p-1.5 text-mist/50 hover:text-ivory" aria-label="Fermer">
              <X className="h-4 w-4" />
            </button>
          </div>
        </DialogHeader>

        <div className="space-y-3 px-5 py-5">
          {(submission.text_answer || submission.file_uri) && (
            <div className="rounded-xl border border-white/10 bg-forest-950/50 p-4">
              <p className="text-[10px] uppercase tracking-[0.14em] text-mist/40">Réponse rédigée</p>
              {submission.text_answer && (
                <p className="mt-1.5 whitespace-pre-wrap text-[12.5px] leading-relaxed text-mist/75">
                  {submission.text_answer}
                </p>
              )}
              {submission.file_uri && (
                <button
                  onClick={openFile}
                  disabled={opening}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-gold/35 bg-gold/[0.07] px-3.5 py-1.5 text-[11.5px] font-medium text-gold disabled:opacity-50"
                >
                  {opening ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Paperclip className="h-3.5 w-3.5" />}
                  Ouvrir la pièce jointe
                </button>
              )}
            </div>
          )}

          {hasQuestions && (
            <div className="space-y-2.5">
              {submission.questions.map((q, idx) => {
                const given = submission.answers.find((a) => a.questionId === q.id);
                return (
                  <div key={q.id} className="rounded-xl border border-white/10 bg-forest-950/50 p-4">
                    <p className="text-[12.5px] font-semibold text-ivory">
                      {idx + 1}. {q.prompt}
                    </p>
                    <p className="mt-1.5 text-[12px] text-mist/70">
                      Réponse de l'étudiant : {formatAnswer(q, given?.answer)}
                    </p>
                    {q.type !== "ouvert" && (
                      <p className="mt-1 text-[11.5px] text-emerald-300/80">
                        Bonne réponse : {formatAnswer(q, q.correct)}
                      </p>
                    )}
                    <div className="mt-3 flex items-center gap-2">
                      <label className="text-[10.5px] uppercase tracking-[0.14em] text-mist/45">Points</label>
                      <input
                        type="number"
                        min={0}
                        max={q.points}
                        step={0.5}
                        value={grades[q.id] ?? ""}
                        onChange={(e) => setGrades((prev) => ({ ...prev, [q.id]: e.target.value }))}
                        className="w-20 rounded-lg border border-white/15 bg-forest-900 px-2.5 py-1.5 text-[12px] text-ivory focus:border-gold/50 focus:outline-none"
                      />
                      <span className="text-[11px] text-mist/45">/ {q.points} pt</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {!hasQuestions && (
            <div className="rounded-xl border border-white/10 bg-forest-950/50 p-4">
              <label className="text-[10.5px] uppercase tracking-[0.14em] text-mist/45">Note sur 100</label>
              <input
                type="number"
                min={0}
                max={100}
                value={percent}
                onChange={(e) => setPercent(e.target.value)}
                className="mt-1.5 w-28 rounded-lg border border-white/15 bg-forest-900 px-2.5 py-1.5 text-[12px] text-ivory focus:border-gold/50 focus:outline-none"
              />
            </div>
          )}

          <div className="rounded-xl border border-white/10 bg-forest-950/50 p-4">
            <label className="text-[10.5px] uppercase tracking-[0.14em] text-mist/45">
              Retour à l'étudiant (facultatif)
            </label>
            <textarea
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              rows={4}
              placeholder="Ce qui est bien, ce qui reste à travailler…"
              className="mt-1.5 w-full resize-y rounded-lg border border-white/15 bg-forest-900 p-3 text-[12.5px] text-ivory placeholder:text-mist/30 focus:border-gold/50 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between rounded-xl border border-gold/25 bg-gold/[0.05] px-4 py-3">
            <span className="text-[11.5px] text-mist/60">Résultat de la correction</span>
            <span
              className={cn(
                "rounded-full px-3 py-1 text-[11.5px] font-semibold",
                willPass ? "bg-emerald-500/15 text-emerald-300" : "bg-red-500/15 text-red-300"
              )}
            >
              {preview} % · {willPass ? "Validé" : "À retravailler"} (seuil {submission.passing_score} %)
            </span>
          </div>
        </div>

        <div className="sticky bottom-0 flex items-center justify-end gap-2 border-t border-white/10 bg-forest-900/95 px-5 py-3 backdrop-blur">
          <button onClick={onClose} className="rounded-full border border-white/15 px-4 py-2 text-[12px] text-mist/70">
            Annuler
          </button>
          <button
            onClick={submit}
            disabled={busy}
            className="rounded-full bg-gold px-5 py-2 text-[12px] font-semibold text-forest-950 disabled:opacity-50"
          >
            {busy ? "Enregistrement…" : "Enregistrer la correction"}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
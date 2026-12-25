import { CheckCircle2, Clock, MessageSquare, XCircle } from "lucide-react";
import { shortDate } from "@/lib/format";

const formatAnswer = (question, answer) => {
  if (question?.type === "qcm")
    return Array.isArray(answer) && answer.length ? answer.join(" · ") : "Aucune réponse";
  if (question?.type === "vrai_faux")
    return answer === "vrai" ? "Vrai" : answer === "faux" ? "Faux" : "Aucune réponse";
  return String(answer ?? "").trim() || "Aucune réponse";
};

// Résultat d'une copie : correction automatique, correction du coach ou attente.
export default function CorrectionView({ submission, questions }) {
  const pending = submission.status !== "corrigé";
  const rows =
    submission.correction ??
    (submission.answers ?? []).map((a) => {
      const q = questions.find((x) => x.id === a.questionId);
      return {
        questionId: a.questionId,
        prompt: q?.prompt ?? "",
        type: q?.type ?? "ouvert",
        points: q?.points ?? 0,
        answer: a.answer,
        awarded: null,
        correct: "",
        explanation: "",
      };
    });

  return (
    <div className="rounded-xl border border-white/10 bg-forest-950/50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-mist/45">
          Tentative {submission.attempt_number} · {shortDate(submission.submitted_at)}
        </p>
        {pending ? (
          <span className="flex items-center gap-1.5 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10.5px] font-semibold text-amber-300">
            <Clock className="h-3 w-3" /> En attente de correction
          </span>
        ) : submission.passed ? (
          <span className="flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10.5px] font-semibold text-emerald-300">
            <CheckCircle2 className="h-3 w-3" /> Réussi · {submission.percent} %
          </span>
        ) : (
          <span className="flex items-center gap-1.5 rounded-full bg-red-500/15 px-2.5 py-0.5 text-[10.5px] font-semibold text-red-300">
            <XCircle className="h-3 w-3" /> À retravailler · {submission.percent} %
          </span>
        )}
      </div>

      {pending && (
        <p className="mt-2.5 text-[12px] leading-relaxed text-mist/60">
          Votre copie a bien été remise. Le coach la corrige et sa note apparaîtra ici.
        </p>
      )}

      {!pending && (
        <p className="mt-2.5 text-[12px] text-mist/55">
          Score : <span className="font-data text-gold">{submission.score}</span> / {submission.max_score}
          {submission.corrected_by ? ` · ${submission.corrected_by}` : ""}
        </p>
      )}

      {submission.text_answer && (
        <div className="mt-3 rounded-lg border border-white/10 bg-forest-900/60 p-3">
          <p className="text-[10px] uppercase tracking-[0.14em] text-mist/40">Votre réponse</p>
          <p className="mt-1 whitespace-pre-wrap text-[12.5px] leading-relaxed text-mist/75">
            {submission.text_answer}
          </p>
          {submission.has_file && (
            <p className="mt-2 text-[11px] text-gold/70">Pièce jointe transmise au coach.</p>
          )}
        </div>
      )}

      {rows.length > 0 && (
        <div className="mt-3 space-y-2.5">
          {rows.map((r, i) => (
            <div key={r.questionId} className="rounded-lg border border-white/10 bg-forest-900/60 p-3">
              <div className="flex items-start justify-between gap-2">
                <p className="text-[12px] font-semibold text-ivory">
                  {i + 1}. {r.prompt}
                </p>
                {r.awarded != null && (
                  <span className="shrink-0 font-data text-[11px] text-gold">
                    {r.awarded} / {r.points} pt
                  </span>
                )}
              </div>
              <p className="mt-1.5 text-[12px] text-mist/70">
                Votre réponse : {formatAnswer(r, r.answer)}
              </p>
              {!pending && r.type !== "ouvert" && (
                <p className="mt-1 text-[11.5px] text-emerald-300/80">
                  Bonne réponse : {formatAnswer(r, r.correct)}
                </p>
              )}
              {!pending && r.explanation && (
                <p className="mt-1.5 rounded-lg bg-gold/[0.06] px-2.5 py-2 text-[11.5px] leading-relaxed text-mist/65">
                  {r.explanation}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {!pending && submission.feedback && (
        <div className="mt-3 rounded-lg border border-gold/25 bg-gold/[0.06] p-3">
          <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-gold/80">
            <MessageSquare className="h-3 w-3" /> Retour du coach
          </p>
          <p className="mt-1.5 whitespace-pre-wrap text-[12.5px] leading-relaxed text-mist/75">
            {submission.feedback}
          </p>
        </div>
      )}
    </div>
  );
}
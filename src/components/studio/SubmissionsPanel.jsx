import { useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { Clock, ListChecks } from "lucide-react";
import SubmissionGrader from "@/components/studio/SubmissionGrader";
import { cn } from "@/lib/utils";
import { shortDate } from "@/lib/format";

// Liste des copies remises par les étudiants, avec correction des devoirs.
export default function SubmissionsPanel({ submissions }) {
  const router = useRouter();
  const [filter, setFilter] = useState("à corriger");
  const [selected, setSelected] = useState(null);

  const pending = submissions.filter((s) => s.status === "à corriger");
  const corrected = submissions.filter((s) => s.status === "corrigé");
  const list = filter === "à corriger" ? pending : corrected;

  return (
    <div className="rounded-2xl border border-white/10 bg-forest-900/50 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-display text-[16px] text-ivory">Copies des étudiants</p>
          <p className="mt-0.5 text-[11.5px] text-mist/45">
            Les quiz fermés sont corrigés automatiquement. Les devoirs et questions ouvertes arrivent ici.
          </p>
        </div>
        <div className="flex gap-1.5">
          {[
            { key: "à corriger", label: `À corriger (${pending.length})` },
            { key: "corrigé", label: `Corrigées (${corrected.length})` },
          ].map((t) => (
            <button
              key={t.key}
              onClick={() => setFilter(t.key)}
              className={cn(
                "rounded-full border px-3.5 py-1.5 text-[11.5px] font-medium transition-colors",
                filter === t.key
                  ? "border-gold/50 bg-gold/10 text-gold"
                  : "border-white/10 text-mist/55 hover:text-ivory"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {list.length === 0 ? (
        <p className="mt-5 rounded-xl border border-dashed border-white/10 px-4 py-8 text-center text-[12px] text-mist/40">
          {filter === "à corriger"
            ? "Aucune copie en attente de correction."
            : "Aucune copie corrigée pour l'instant."}
        </p>
      ) : (
        <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
          {list.map((s) => (
            <button
              key={s.id}
              onClick={() => setSelected(s)}
              className="flex items-start justify-between gap-3 rounded-xl border border-white/10 bg-forest-950/40 px-4 py-3 text-left transition-colors hover:border-gold/35"
            >
              <div className="min-w-0">
                <p className="truncate text-[12.5px] font-semibold text-ivory">{s.name}</p>
                <p className="mt-0.5 truncate text-[11px] text-mist/50">
                  {s.lessonTitle} · {s.courseTitle}
                </p>
                <p className="mt-1 text-[10.5px] text-mist/35">
                  {s.lessonType === "quiz" ? "Quiz" : s.lessonType === "etude_cas" ? "Étude de cas" : "Exercice"}
                  {s.attempt_number > 1 ? ` · tentative ${s.attempt_number}` : ""} · {shortDate(s.submitted_at)}
                </p>
              </div>
              {s.status === "à corriger" ? (
                <span className="flex shrink-0 items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10.5px] font-semibold text-amber-300">
                  <Clock className="h-3 w-3" /> Corriger
                </span>
              ) : (
                <span
                  className={cn(
                    "shrink-0 rounded-full px-2.5 py-0.5 font-data text-[10.5px] font-semibold",
                    s.passed ? "bg-emerald-500/15 text-emerald-300" : "bg-red-500/15 text-red-300"
                  )}
                >
                  {s.percent} %
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      {!submissions.length && (
        <p className="mt-3 flex items-center gap-2 text-[11px] text-mist/35">
          <ListChecks className="h-3.5 w-3.5" /> Les copies apparaîtront dès qu'un étudiant aura remis une évaluation.
        </p>
      )}

      {selected && (
        <SubmissionGrader
          submission={selected}
          onClose={() => setSelected(null)}
          onSaved={() => router.invalidate()}
        />
      )}
    </div>
  );
}
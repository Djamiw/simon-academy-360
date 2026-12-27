import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ListChecks,
  Loader2,
  Sparkles,
  Trash2,
} from "lucide-react";
import { TInput, TArea, LinesField } from "@/components/studio/Fields";
import { LESSON_TYPES } from "@/lib/transformationShared";
import { cn } from "@/lib/utils";

export default function LessonEditor({
  lesson,
  mi,
  li,
  lessonCount,
  validated,
  busy,
  onChange,
  onRemove,
  onMove,
  onGenerate,
  onGenerateQuiz,
}) {
  const [open, setOpen] = useState(false);
  const isQuiz = lesson.lesson_type === "quiz";
  const busyGen = busy === `lesson:${mi}:${li}`;
  const busyQuiz = busy === `quiz:${mi}:${li}`;
  const exercise = lesson.exercise ?? { title: "", instructions: "", kind: "individuel" };
  const setExercise = (patch) => onChange({ exercise: { ...exercise, ...patch } });

  return (
    <div className="rounded-xl border border-white/10 bg-forest-950/40 p-3">
      <div className="flex flex-wrap items-start gap-2">
        <span className="mt-2 w-5 shrink-0 text-[10.5px] font-semibold text-mist/35">{li + 1}</span>
        <div className="min-w-[160px] flex-1">
          <input
            value={lesson.title ?? ""}
            onChange={(e) => onChange({ title: e.target.value })}
            className="w-full rounded-lg border border-white/10 bg-forest-900/70 px-2.5 py-1.5 text-[12.5px] text-ivory outline-none focus:border-gold/50"
          />
        </div>
        {!isQuiz && (
          <>
            <input
              type="number"
              min={5}
              max={240}
              value={lesson.duration_min ?? 20}
              onChange={(e) => onChange({ duration_min: Number(e.target.value) || 20 })}
              title="Durée en minutes"
              className="w-16 rounded-lg border border-white/10 bg-forest-900/70 px-2 py-1.5 text-[12px] text-ivory outline-none focus:border-gold/50"
            />
            <select
              value={lesson.lesson_type ?? "texte"}
              onChange={(e) => onChange({ lesson_type: e.target.value })}
              className="rounded-lg border border-white/10 bg-forest-900/70 px-2 py-1.5 text-[11.5px] text-ivory outline-none focus:border-gold/50"
            >
              {LESSON_TYPES.map((t) => (
                <option key={t.value} value={t.value} className="bg-forest-900">
                  {t.label}
                </option>
              ))}
            </select>
          </>
        )}
        {isQuiz && (
          <span className="rounded-full border border-violet-400/40 bg-violet-400/10 px-2.5 py-1 text-[10.5px] font-semibold text-violet-200">
            Quiz · {lesson.quiz?.questions?.length ?? 0} question(s)
          </span>
        )}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onMove(-1)}
            disabled={li === 0}
            title="Monter"
            className="rounded-lg p-1 text-mist/40 hover:text-gold disabled:opacity-20"
          >
            <ArrowUp className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onMove(1)}
            disabled={li === lessonCount - 1}
            title="Descendre"
            className="rounded-lg p-1 text-mist/40 hover:text-gold disabled:opacity-20"
          >
            <ArrowDown className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onRemove}
            title="Supprimer la leçon"
            className="rounded-lg p-1 text-mist/40 hover:text-red-400"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {!isQuiz && (
        <>
          <input
            value={lesson.objective ?? ""}
            onChange={(e) => onChange({ objective: e.target.value })}
            placeholder="Objectif pédagogique de la leçon"
            className="mt-2 w-full rounded-lg border border-white/10 bg-forest-900/70 px-2.5 py-1.5 text-[11.5px] text-mist/80 outline-none focus:border-gold/50"
          />
          {lesson.sources?.length > 0 && (
            <p className="mt-1.5 truncate text-[10.5px] text-mist/45" title={lesson.sources.join(" · ")}>
              Réf. source : {lesson.sources.slice(0, 3).join(" · ")}
            </p>
          )}
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {lesson.ai_added_examples?.length > 0 && (
              <span
                className="inline-flex items-center gap-1 rounded-full border border-violet-400/35 bg-violet-400/10 px-2.5 py-1 text-[10.5px] font-medium text-violet-200"
                title={lesson.ai_added_examples.join(" · ")}
              >
                Ajouts IA : {lesson.ai_added_examples.length}
              </span>
            )}
            {lesson.generated ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-400/10 px-2.5 py-1 text-[10.5px] font-medium text-emerald-300">
                <CheckCircle2 className="h-3 w-3" /> Contenu généré
              </span>
            ) : (
              <button
                type="button"
                onClick={onGenerate}
                disabled={!validated || busyGen}
                title={validated ? "Générer le contenu de cette leçon (1 appel IA)" : "Validez d'abord le programme"}
                className={cn(
                  "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10.5px] font-medium",
                  validated
                    ? "border-gold/40 text-gold hover:bg-gold/10"
                    : "border-white/10 text-mist/30"
                )}
              >
                {busyGen ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
                {busyGen ? "Génération…" : lesson.generated === false && lesson.content ? "Régénérer" : "Générer"}
              </button>
            )}
            {lesson.generated && (
              <>
                <button
                  type="button"
                  onClick={onGenerate}
                  disabled={!validated || busyGen}
                  title="Régénérer le contenu (1 appel IA)"
                  className="inline-flex items-center gap-1 rounded-full border border-white/10 px-2.5 py-1 text-[10.5px] text-mist/55 hover:text-gold disabled:opacity-40"
                >
                  {busyGen ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
                  Régénérer
                </button>
                <button
                  type="button"
                  onClick={onGenerateQuiz}
                  disabled={!validated || busyQuiz}
                  title="Générer un quiz pour cette leçon (1 appel IA)"
                  className="inline-flex items-center gap-1 rounded-full border border-violet-400/35 px-2.5 py-1 text-[10.5px] text-violet-200 hover:bg-violet-400/10 disabled:opacity-40"
                >
                  {busyQuiz ? <Loader2 className="h-3 w-3 animate-spin" /> : <ListChecks className="h-3 w-3" />}
                  {busyQuiz ? "Quiz…" : "Générer le quiz"}
                </button>
                <button
                  type="button"
                  onClick={() => setOpen((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-full border border-white/10 px-2.5 py-1 text-[10.5px] text-mist/55 hover:text-ivory"
                >
                  {open ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                  {open ? "Fermer" : "Modifier le contenu"}
                </button>
              </>
            )}
          </div>
        </>
      )}

      {isQuiz && lesson.quiz?.questions?.length > 0 && (
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="mt-2 inline-flex items-center gap-1 text-[10.5px] text-mist/50 hover:text-ivory"
        >
          {open ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          {open ? "Masquer les questions" : "Voir les questions"}
        </button>
      )}

      {open && !isQuiz && (
        <div className="mt-3 space-y-3">
          <TArea
            label="Contenu pédagogique (Markdown)"
            rows={10}
            value={lesson.content ?? ""}
            onChange={(v) => onChange({ content: v })}
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <TInput label="Titre de l'exercice" value={exercise.title} onChange={(v) => setExercise({ title: v })} />
            <TInput label="Type d'exercice" value={exercise.kind} onChange={(v) => setExercise({ kind: v })} />
          </div>
          <TArea label="Consignes de l'exercice" rows={3} value={exercise.instructions} onChange={(v) => setExercise({ instructions: v })} />
          <LinesField label="Questions de réflexion" rows={2} value={lesson.reflection_questions ?? []} onChange={(v) => onChange({ reflection_questions: v })} />
          <LinesField label="Points clés à retenir" rows={2} value={lesson.key_points ?? []} onChange={(v) => onChange({ key_points: v })} />
          {(lesson.ai_added_examples?.length ?? 0) > 0 && (
            <LinesField label="Ajouts IA (hors source)" rows={2} value={lesson.ai_added_examples ?? []} onChange={(v) => onChange({ ai_added_examples: v })} />
          )}
          <LinesField label="Références aux sources" rows={2} value={lesson.sources ?? []} onChange={(v) => onChange({ sources: v })} />
        </div>
      )}

      {open && isQuiz && (
        <ol className="mt-2 space-y-2">
          {(lesson.quiz?.questions ?? []).map((q, i) => (
            <li key={q.id ?? i} className="rounded-lg border border-white/10 bg-forest-900/60 p-2.5 text-[11.5px]">
              <p className="font-medium text-ivory">
                {i + 1}. {q.prompt}
              </p>
              <p className="mt-1 text-[10.5px] text-mist/45">
                {q.type} · {q.points} pt · {q.difficulty}
                {q.skill ? ` · ${q.skill}` : ""}
              </p>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
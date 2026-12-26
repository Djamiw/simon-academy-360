import { ArrowDown, ArrowUp, Loader2, Plus, Sparkles, Trash2 } from "lucide-react";
import { TInput, TArea, LinesField } from "@/components/studio/Fields";
import LessonEditor from "@/components/studio/transformation/LessonEditor";

export default function ModuleEditor({
  module,
  mi,
  moduleCount,
  validated,
  busy,
  onModuleChange,
  onRemove,
  onMove,
  onAddLesson,
  onLessonChange,
  onRemoveLesson,
  onMoveLesson,
  onGenerateLesson,
  onGenerateModule,
  onGenerateQuiz,
}) {
  const lessons = module.lessons ?? [];
  const pending = lessons.filter((l) => l.lesson_type !== "quiz" && !l.generated).length;
  const moduleBusy = busy === `module:${mi}`;

  return (
    <div className="rounded-2xl border border-white/10 bg-forest-900/50 p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-gold/70">
          Module {mi + 1} · {lessons.length} leçon(s)
        </p>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onMove(-1)}
            disabled={mi === 0}
            title="Monter le module"
            className="rounded-lg p-1 text-mist/40 hover:text-gold disabled:opacity-20"
          >
            <ArrowUp className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onMove(1)}
            disabled={mi === moduleCount - 1}
            title="Descendre le module"
            className="rounded-lg p-1 text-mist/40 hover:text-gold disabled:opacity-20"
          >
            <ArrowDown className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onRemove}
            title="Supprimer le module"
            className="rounded-lg p-1 text-mist/40 hover:text-red-400"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="mt-2.5 space-y-2.5">
        <TInput label="Titre du module" value={module.title ?? ""} onChange={(v) => onModuleChange({ title: v })} />
        <TArea label="Description" rows={2} value={module.description ?? ""} onChange={(v) => onModuleChange({ description: v })} />
        <LinesField label="Objectifs du module" rows={2} value={module.objectives ?? []} onChange={(v) => onModuleChange({ objectives: v })} />
      </div>

      <div className="mt-3 space-y-2">
        {lessons.map((lesson, li) => (
          <LessonEditor
            key={lesson.id || `${mi}-${li}`}
            lesson={lesson}
            mi={mi}
            li={li}
            lessonCount={lessons.length}
            validated={validated}
            busy={busy}
            onChange={(patch) => onLessonChange(li, patch)}
            onRemove={() => onRemoveLesson(li)}
            onMove={(dir) => onMoveLesson(li, dir)}
            onGenerate={() => onGenerateLesson(li)}
            onGenerateQuiz={() => onGenerateQuiz(li)}
          />
        ))}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onAddLesson}
          className="inline-flex items-center gap-1 rounded-full border border-white/15 px-3 py-1.5 text-[11px] text-ivory hover:border-gold/40"
        >
          <Plus className="h-3 w-3" /> Ajouter une leçon
        </button>
        {validated && pending > 0 && (
          <button
            type="button"
            onClick={onGenerateModule}
            disabled={moduleBusy}
            title={`Générer le contenu des ${pending} leçon(s) de ce module`}
            className="inline-flex items-center gap-1 rounded-full border border-gold/40 px-3 py-1.5 text-[11px] text-gold hover:bg-gold/10 disabled:opacity-50"
          >
            {moduleBusy ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
            {moduleBusy ? "Génération…" : `Générer les leçons du module (${pending})`}
          </button>
        )}
      </div>
    </div>
  );
}
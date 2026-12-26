import { useEffect, useState } from "react";
import { toast } from "sonner";
import { CheckCircle2, Loader2, Plus, Save, ShieldCheck, Sparkles } from "lucide-react";
import { TInput, TArea, LinesField } from "@/components/studio/Fields";
import ModuleEditor from "@/components/studio/transformation/ModuleEditor";
import { cn } from "@/lib/utils";

export default function ProposalPanel({
  record,
  busy,
  onSave,
  onValidate,
  onGenerateLesson,
  onGenerateModule,
  onGenerateAll,
  onGenerateQuiz,
}) {
  const [draft, setDraft] = useState(record.proposal);
  useEffect(() => {
    setDraft(record.proposal);
  }, [record.proposal]);

  if (!draft) return null;

  const validated = Boolean(record.program_validated);
  const dirty = JSON.stringify(draft) !== JSON.stringify(record.proposal);
  const modules = draft.modules ?? [];
  const contentLessons = modules.flatMap((m) => m.lessons ?? []).filter((l) => l.lesson_type !== "quiz");
  const pendingLessons = contentLessons.filter((l) => !l.generated);
  const saving = busy === "save";

  const set = (key, value) => setDraft((p) => ({ ...p, [key]: value }));
  const setModule = (mi, patch) =>
    setDraft((p) => ({ ...p, modules: p.modules.map((m, i) => (i === mi ? { ...m, ...patch } : m)) }));
  const addModule = () =>
    setDraft((p) => ({
      ...p,
      modules: [
        ...p.modules,
        { id: `m${Date.now()}`, title: `Module ${p.modules.length + 1}`, description: "", objectives: [], lessons: [] },
      ],
    }));
  const removeModule = (mi) => {
    if (!window.confirm("Supprimer ce module et ses leçons ?")) return;
    setDraft((p) => ({ ...p, modules: p.modules.filter((_, i) => i !== mi) }));
  };
  const moveModule = (mi, dir) =>
    setDraft((p) => {
      const next = [...p.modules];
      const to = mi + dir;
      if (to < 0 || to >= next.length) return p;
      [next[mi], next[to]] = [next[to], next[mi]];
      return { ...p, modules: next };
    });
  const setLesson = (mi, li, patch) =>
    setDraft((p) => ({
      ...p,
      modules: p.modules.map((m, i) =>
        i !== mi ? m : { ...m, lessons: m.lessons.map((l, j) => (j === li ? { ...l, ...patch } : l)) }
      ),
    }));
  const addLesson = (mi) =>
    setDraft((p) => ({
      ...p,
      modules: p.modules.map((m, i) =>
        i !== mi
          ? m
          : {
              ...m,
              lessons: [
                ...m.lessons,
                {
                  id: `l${Date.now()}`,
                  title: "Nouvelle leçon",
                  objective: "",
                  duration_min: 20,
                  lesson_type: "texte",
                  key_points: [],
                  content: "",
                  generated: false,
                },
              ],
            }
      ),
    }));
  const removeLesson = (mi, li) =>
    setDraft((p) => ({
      ...p,
      modules: p.modules.map((m, i) =>
        i !== mi ? m : { ...m, lessons: m.lessons.filter((_, j) => j !== li) }
      ),
    }));
  const moveLesson = (mi, li, dir) =>
    setDraft((p) => ({
      ...p,
      modules: p.modules.map((m, i) => {
        if (i !== mi) return m;
        const next = [...m.lessons];
        const to = li + dir;
        if (to < 0 || to >= next.length) return m;
        [next[li], next[to]] = [next[to], next[li]];
        return { ...m, lessons: next };
      }),
    }));

  const persist = async (label) => {
    if (!dirty) return true;
    return onSave(draft, label);
  };

  const validate = async () => {
    if (!contentLessons.length) {
      toast.error("Ajoutez au moins une leçon avant de valider le programme.");
      return;
    }
    if (!(await persist("Avant validation"))) return;
    await onValidate();
  };

  const genLesson = async (mi, li) => {
    if (!(await persist("Avant génération"))) return;
    await onGenerateLesson(mi, li);
  };
  const genModule = async (mi) => {
    if (!(await persist("Avant génération"))) return;
    await onGenerateModule(mi);
  };
  const genQuiz = async (mi, li) => {
    if (!(await persist("Avant génération"))) return;
    await onGenerateQuiz(mi, li);
  };
  const genAll = async () => {
    if (!(await persist("Avant génération"))) return;
    if (!pendingLessons.length) {
      toast.info("Toutes les leçons sont déjà générées.");
      return;
    }
    if (
      !window.confirm(
        `Générer ${pendingLessons.length} leçon(s) avec l'IA ? Cela consomme ${pendingLessons.length} appel(s) IA.`
      )
    )
      return;
    await onGenerateAll();
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-white/10 bg-forest-900/50 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-gold/70">
            <Sparkles className="h-3.5 w-3.5" /> Phase 2 — Programme proposé
          </p>
          {validated ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-400/10 px-2.5 py-1 text-[10.5px] font-semibold text-emerald-300">
              <CheckCircle2 className="h-3 w-3" /> Programme validé
            </span>
          ) : (
            <span className="rounded-full border border-gold/40 bg-gold/10 px-2.5 py-1 text-[10.5px] font-semibold text-gold">
              En attente de validation
            </span>
          )}
        </div>

        <div className="mt-4">
          <p className="mb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-gold/70">
            Titre retenu
          </p>
          <input
            value={draft.chosen_title ?? ""}
            onChange={(e) => set("chosen_title", e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-forest-900/70 px-3.5 py-2.5 font-display text-[17px] text-ivory outline-none focus:border-gold/50"
          />
          {draft.titles?.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {draft.titles.map((t, i) => (
                <button
                  key={`${t}-${i}`}
                  type="button"
                  onClick={() => set("chosen_title", t)}
                  className={cn(
                    "rounded-full border px-2.5 py-1 text-[11px] transition-colors",
                    draft.chosen_title === t
                      ? "border-gold/50 bg-gold/10 text-gold"
                      : "border-white/10 text-mist/55 hover:border-gold/30"
                  )}
                >
                  {t}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="mt-4 grid gap-3">
          <TArea label="Description de la formation" rows={3} value={draft.description ?? ""} onChange={(v) => set("description", v)} />
          <LinesField label="Objectifs pédagogiques" rows={3} value={draft.objectives ?? []} onChange={(v) => set("objectives", v)} />
          <div className="grid gap-3 sm:grid-cols-2">
            <LinesField label="Prérequis" rows={2} value={draft.prerequisites ?? []} onChange={(v) => set("prerequisites", v)} />
            <LinesField label="Compétences attendues" rows={2} value={draft.skills ?? []} onChange={(v) => set("skills", v)} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <TInput label="Durée recommandée" value={draft.duration ?? ""} onChange={(v) => set("duration", v)} />
            <TArea label="Modalités d'évaluation" rows={2} value={draft.evaluation ?? ""} onChange={(v) => set("evaluation", v)} />
          </div>
        </div>
      </div>

      <div className="space-y-3">
        {modules.map((module, mi) => (
          <ModuleEditor
            key={module.id || mi}
            module={module}
            mi={mi}
            moduleCount={modules.length}
            validated={validated}
            busy={busy}
            onModuleChange={(patch) => setModule(mi, patch)}
            onRemove={() => removeModule(mi)}
            onMove={(dir) => moveModule(mi, dir)}
            onAddLesson={() => addLesson(mi)}
            onLessonChange={(li, patch) => setLesson(mi, li, patch)}
            onRemoveLesson={(li) => removeLesson(mi, li)}
            onMoveLesson={(li, dir) => moveLesson(mi, li, dir)}
            onGenerateLesson={(li) => genLesson(mi, li)}
            onGenerateModule={() => genModule(mi)}
            onGenerateQuiz={(li) => genQuiz(mi, li)}
          />
        ))}
        <button
          type="button"
          onClick={addModule}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-4 py-2 text-[11.5px] text-ivory hover:border-gold/40"
        >
          <Plus className="h-3.5 w-3.5" /> Ajouter un module
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-white/10 bg-forest-900/40 p-4">
        <button
          type="button"
          onClick={() => persist("Avant modification manuelle")}
          disabled={!dirty || saving}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-4 py-2 text-[12px] text-ivory disabled:opacity-40"
        >
          {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
          Enregistrer les modifications
        </button>
        {(!validated || dirty) && (
          <button
            type="button"
            onClick={validate}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-full bg-gold px-5 py-2 text-[12px] font-semibold text-forest-950 disabled:opacity-50"
          >
            <ShieldCheck className="h-3.5 w-3.5" /> Valider le programme
          </button>
        )}
        {validated && (
          <button
            type="button"
            onClick={genAll}
            disabled={!pendingLessons.length || saving}
            title="Générer le contenu de toutes les leçons restantes"
            className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 px-4 py-2 text-[12px] text-gold hover:bg-gold/10 disabled:opacity-40"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Générer toutes les leçons restantes ({pendingLessons.length})
          </button>
        )}
        <span className="ml-auto text-[10.5px] text-mist/40">
          {contentLessons.filter((l) => l.generated).length} / {contentLessons.length} leçon(s) générée(s)
        </span>
      </div>
    </div>
  );
}
import { useState } from "react";
import { Loader2, SlidersHorizontal, Sparkles } from "lucide-react";
import { TInput, TArea, TSelect } from "@/components/studio/Fields";
import {
  EXERCISE_TYPES,
  FORMATS,
  MODES,
  STYLES,
  normalizeParams,
} from "@/lib/transformationShared";
import { cn } from "@/lib/utils";

export default function ParamsPanel({
  initialParams,
  hasAnalysis,
  onSubmit,
  busy,
  submitLabel = "Proposer le programme",
  destructiveConfirm = false,
}) {
  const [params, setParams] = useState(() => normalizeParams(initialParams));
  const set = (key, value) => setParams((p) => ({ ...p, [key]: value }));
  const toggleExercise = (type) =>
    setParams((p) => ({
      ...p,
      exercise_types: p.exercise_types.includes(type)
        ? p.exercise_types.filter((t) => t !== type)
        : [...p.exercise_types, type],
    }));

  const submit = () => {
    if (!hasAnalysis) return;
    if (
      destructiveConfirm &&
      !window.confirm(
        "Régénérer le programme ? La version actuelle restera consultable dans l'historique des versions."
      )
    )
      return;
    onSubmit(params);
  };

  return (
    <div className="rounded-2xl border border-white/10 bg-forest-900/50 p-5">
      <p className="flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-gold/70">
        <SlidersHorizontal className="h-3.5 w-3.5" /> Paramètres pédagogiques
      </p>
      <p className="mt-1.5 text-[12px] leading-relaxed text-mist/50">
        Précisez le cadre souhaité. Laissez un champ vide pour que l'IA le recommande.
      </p>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <TInput label="Public cible" value={params.audience} onChange={(v) => set("audience", v)} placeholder="Ex. : jeunes entrepreneurs" />
        <TInput label="Âge / tranche d'âge" value={params.age_range} onChange={(v) => set("age_range", v)} placeholder="Ex. : 18-30 ans" />
        <TInput label="Niveau de départ" value={params.level} onChange={(v) => set("level", v)} placeholder="Ex. : débutant" />
        <TInput label="Langue" value={params.language} onChange={(v) => set("language", v)} />
        <TInput label="Résultat attendu" value={params.outcome} onChange={(v) => set("outcome", v)} placeholder="Ex. : savoir construire un budget" />
        <TInput label="Durée souhaitée" value={params.duration} onChange={(v) => set("duration", v)} placeholder="Ex. : 3 heures" />
        <TInput label="Nombre de modules" type="number" min={1} max={8} value={params.modules_count} onChange={(v) => set("modules_count", v)} />
        <TInput label="Nombre de leçons (total)" type="number" min={1} max={30} value={params.lessons_count} onChange={(v) => set("lessons_count", v)} />
        <TInput label="Rythme d'apprentissage" value={params.pace} onChange={(v) => set("pace", v)} placeholder="Ex. : 2 séances par semaine" />
        <TSelect label="Format" value={params.format} onChange={(v) => set("format", v)} options={FORMATS} />
        <TInput label="Ton pédagogique" value={params.tone} onChange={(v) => set("tone", v)} placeholder="Ex. : chaleureux et concret" />
        <TSelect label="Style pédagogique" value={params.style} onChange={(v) => set("style", v)} options={STYLES} />
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <TArea label="Contexte géographique et professionnel" rows={2} value={params.context} onChange={(v) => set("context", v)} placeholder="Ex. : Burkina Faso, secteur informel" />
        <TArea label="Modalités d'évaluation" rows={2} value={params.evaluation} onChange={(v) => set("evaluation", v)} placeholder="Ex. : quiz par module + projet final" />
        <TArea label="Types d'exercices souhaités" rows={2} value={params.exercise_types.join(", ")} onChange={(v) => set("exercise_types", v.split(",").map((x) => x.trim()).filter(Boolean))} hint="Séparez par des virgules, ou cliquez ci-dessous." />
        <TInput label="Besoins d'accessibilité" value={params.accessibility} onChange={(v) => set("accessibility", v)} placeholder="Ex. : phrases courtes, lecture mobile" />
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {EXERCISE_TYPES.map((type) => {
          const active = params.exercise_types.includes(type);
          return (
            <button
              key={type}
              type="button"
              onClick={() => toggleExercise(type)}
              className={cn(
                "rounded-full border px-2.5 py-1 text-[11px] transition-colors",
                active
                  ? "border-gold/50 bg-gold/10 text-gold"
                  : "border-white/10 text-mist/55 hover:border-gold/30"
              )}
            >
              {type}
            </button>
          );
        })}
      </div>

      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {MODES.map((m) => {
          const active = params.mode === m.value;
          return (
            <button
              key={m.value}
              type="button"
              onClick={() => set("mode", m.value)}
              className={cn(
                "rounded-xl border p-3 text-left transition-colors",
                active ? "border-gold/50 bg-gold/[0.07]" : "border-white/10 bg-forest-900/60 hover:border-gold/30"
              )}
            >
              <span className="block text-[12px] font-semibold text-ivory">{m.label}</span>
              <span className="mt-0.5 block text-[11px] leading-relaxed text-mist/45">{m.hint}</span>
            </button>
          );
        })}
      </div>

      <button
        onClick={submit}
        disabled={busy || !hasAnalysis}
        className="mt-5 inline-flex items-center gap-2 rounded-full bg-gold px-5 py-2.5 text-[12.5px] font-semibold text-forest-950 disabled:opacity-50"
      >
        {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
        {busy ? "L'ingénieur IA rédige le programme…" : submitLabel}
      </button>
      {!hasAnalysis && (
        <p className="mt-2 text-[10.5px] text-amber-200/70">
          Lancez d'abord l'analyse du document (onglet « Analyse »).
        </p>
      )}
      <p className="mt-2 text-[10.5px] text-mist/40">
        Coût : 1 appel IA. Le programme proposé reste modifiable et n'est jamais publié automatiquement.
      </p>
    </div>
  );
}
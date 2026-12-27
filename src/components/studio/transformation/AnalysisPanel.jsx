import { AlertTriangle, ArrowRight, Lightbulb, Loader2, RefreshCw, Sparkles } from "lucide-react";

function Chips({ items }) {
  if (!items?.length) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((item, i) => (
        <span
          key={`${item}-${i}`}
          className="rounded-full border border-gold/25 bg-gold/[0.07] px-2.5 py-1 text-[11px] text-gold/90"
        >
          {item}
        </span>
      ))}
    </div>
  );
}

function Section({ title, children }) {
  if (!children) return null;
  return (
    <div>
      <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-gold/70">{title}</p>
      <div className="mt-1.5 text-[12.5px] leading-relaxed text-mist/70">{children}</div>
    </div>
  );
}

function Bullets({ items }) {
  if (!items?.length) return null;
  return (
    <ul className="space-y-1">
      {items.map((item, i) => (
        <li key={`${item}-${i}`} className="flex gap-2">
          <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-gold/70" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

export default function AnalysisPanel({ record, onAnalyze, busy, onNext, quota }) {
  const meta = record.extraction_meta ?? {};
  const segments = Math.min(meta.segments_total || 1, 6);
  const analysis = record.analysis;

  if (!record.extracted_text) {
    const isMedia = ["audio", "video"].includes(record.source_type);
    return (
      <div className="rounded-2xl border border-dashed border-white/15 p-8 text-center">
        <p className="font-display text-[17px] text-ivory">
          {isMedia ? "Transcrivez d'abord l'audio ou la vidéo" : "Préparez d'abord le texte de la source"}
        </p>
        <p className="mx-auto mt-1.5 max-w-md text-[12px] leading-relaxed text-mist/50">
          {isMedia
            ? "Lancez la transcription automatique ou fournissez une transcription dans la colonne « Source »."
            : "L'analyse ne peut porter que sur le contenu réellement préparé. Utilisez le bouton de la colonne « Source »."}
        </p>
      </div>
    );
  }

  if (!analysis) {
    return (
      <div className="rounded-2xl border border-white/10 bg-forest-900/50 p-5">
        <p className="flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-gold/70">
          <Sparkles className="h-3.5 w-3.5" /> Phase 1 — Analyse
        </p>
        <h3 className="mt-2 font-display text-[19px] text-ivory">Comprendre la source</h3>
        <p className="mt-1.5 max-w-xl text-[12.5px] leading-relaxed text-mist/55">
          L'ingénieur pédagogique IA lit le texte ou la transcription, repère les thématiques,
          concepts, compétences et exemples, puis signale ce qui manque pour construire une formation.
        </p>
        <button
          onClick={() => onAnalyze()}
          disabled={busy}
          className="mt-4 inline-flex items-center gap-2 rounded-full bg-gold px-5 py-2.5 text-[12.5px] font-semibold text-forest-950 disabled:opacity-50"
        >
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
          {busy ? "Analyse en cours…" : "Lancer l'analyse IA"}
        </button>
        <p className="mt-2 text-[10.5px] text-mist/40">
          {segments} segment(s) de texte seront analysés · {segments + 1} appel(s) IA.
          {quota ? ` Quota IA du jour : ${quota.used}/${quota.limit} opérations.` : ""}
          {meta.segments_total > 6
            ? " La source est longue : les segments sont répartis du début à la fin."
            : ""}
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-white/10 bg-forest-900/50 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-gold/70">
          <Sparkles className="h-3.5 w-3.5" /> Phase 1 — Analyse terminée
        </p>
        <button
          onClick={() => {
            if (window.confirm(`Relancer l'analyse ? (${segments + 1} appels IA)`)) onAnalyze(true);
          }}
          disabled={busy}
          className="inline-flex items-center gap-1 text-[10.5px] text-mist/50 hover:text-gold disabled:opacity-40"
        >
          <RefreshCw className="h-3 w-3" /> Relancer l'analyse
        </button>
      </div>

      <p className="mt-2 text-[10.5px] text-mist/45">
        {analysis.segments_analyzed ?? segments} segment(s) sur {analysis.segments_total ?? segments} ·
        couverture {analysis.coverage_percent ?? 100} % du texte
      </p>

      <div className="mt-4 space-y-4">
        <Section title="Résumé fidèle">
          <p>{analysis.summary}</p>
        </Section>
        <Section title="Thématiques principales">
          <Chips items={analysis.themes} />
        </Section>
        <Section title="Concepts essentiels">
          <Chips items={analysis.concepts} />
        </Section>
        <Section title="Compétences identifiées">
          <Bullets items={analysis.skills} />
        </Section>
        <Section title="Exemples présents dans la source">
          <Bullets items={analysis.examples} />
        </Section>
        <Section title="Public potentiellement concerné">
          <p>{analysis.audience}</p>
        </Section>
        {analysis.missing?.length > 0 && (
          <div className="rounded-xl border border-amber-400/25 bg-amber-400/[0.06] p-3.5">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-300">
              <AlertTriangle className="h-3.5 w-3.5" /> Informations manquantes
            </p>
            <div className="mt-1.5 text-[12px] text-amber-100/80">
              <Bullets items={analysis.missing} />
            </div>
          </div>
        )}
        <Section title="Recommandations pédagogiques">
          <Bullets items={analysis.recommendations} />
        </Section>
        <Section title="Références utiles (repères temporels / sections / pages)">
          <Bullets items={analysis.references} />
        </Section>
      </div>

      {onNext && (
        <button
          onClick={onNext}
          className="mt-5 inline-flex items-center gap-2 rounded-full border border-gold/40 px-4 py-2 text-[12px] font-medium text-gold hover:bg-gold/10"
        >
          <Lightbulb className="h-3.5 w-3.5" /> Définir les paramètres et proposer le programme
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}
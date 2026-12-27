import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, History, Sparkles } from "lucide-react";
import { listTransformations } from "@/lib/transformation";
import { listStudioResources } from "@/lib/studio";
import NewTransformationPanel from "@/components/studio/transformation/NewTransformationPanel";
import StatusBadge from "@/components/studio/transformation/StatusBadge";
import { SOURCE_LABELS } from "@/lib/transformationShared";
import { shortDate } from "@/lib/format";

export const Route = createFileRoute("/_authed/studio/transformation-ia/")({
  loader: async () => {
    const [list, resources] = await Promise.all([listTransformations(), listStudioResources()]);
    return {
      transformations: list.transformations,
      quota: list.quota,
      resources: resources.resources.filter((r) => r.file_uri || r.external_url),
    };
  },
  component: TransformationIndex,
  head: () => ({ meta: [{ title: "Studio de transformation IA — Studio pédagogique" }] }),
});

function TransformationIndex() {
  const { transformations, resources, quota } = Route.useLoaderData();

  return (
    <div className="space-y-6">
      <div className="grid gap-2 sm:grid-cols-2">
        <Link
          to="/studio/formations/nouvelle"
          preload={false}
          className="rounded-2xl border border-white/10 bg-forest-900/40 p-3.5 transition-colors hover:border-gold/30"
        >
          <p className="text-[12.5px] font-semibold text-ivory">Créer manuellement</p>
          <p className="mt-0.5 text-[11px] text-mist/50">
            Assistant en 6 étapes : vous rédigez modules et leçons.
          </p>
        </Link>
        <div className="rounded-2xl border border-gold/50 bg-gold/[0.08] p-3.5">
          <p className="flex items-center gap-1.5 text-[12.5px] font-semibold text-ivory">
            <Sparkles className="h-3.5 w-3.5 text-gold" /> Créer avec l'IA
          </p>
          <p className="mt-0.5 text-[11px] text-mist/55">
            À partir d'un document, d'une conférence vidéo, d'un podcast, d'une transcription ou d'une
            idée, avec validation humaine.
          </p>
        </div>
      </div>

      <NewTransformationPanel resources={resources} quota={quota} />

      <section>
        <p className="flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.2em] text-gold/70">
          <History className="h-3.5 w-3.5" /> Historique des transformations IA
        </p>
        {transformations.length === 0 ? (
          <p className="mt-3 rounded-2xl border border-dashed border-white/10 p-6 text-center text-[12px] text-mist/45">
            Aucune transformation pour l'instant. Choisissez une source ci-dessus pour commencer.
          </p>
        ) : (
          <div className="mt-3 space-y-2">
            {transformations.map((t) => (
              <Link
                key={t.id}
                to="/studio/transformation-ia/$id"
                params={{ id: t.id }}
                preload={false}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-forest-900/40 p-4 transition-colors hover:border-gold/35"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-[15px] text-ivory">{t.title}</p>
                  <p className="mt-0.5 text-[11px] text-mist/45">
                    {SOURCE_LABELS[t.source_type] ?? t.source_type} · {shortDate(t.created_date)} ·{" "}
                    {t.ai_calls} appel(s) IA
                  </p>
                </div>
                <StatusBadge status={t.status} error={t.last_error} />
                <ArrowRight className="h-4 w-4 shrink-0 text-mist/35" />
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
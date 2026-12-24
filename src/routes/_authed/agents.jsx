import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Check, X, Clock } from "lucide-react";
import AgentGrid from "@/components/coach/AgentGrid";
import { getAgentWorkspace, runAgentTask, updateAgentTask } from "@/lib/coachSpace";
import { shortDate } from "@/lib/format";

export const Route = createFileRoute("/_authed/agents")({
  loader: async () => getAgentWorkspace(),
  component: AgentsPage,
  head: () => ({ meta: [{ title: "Mes collaborateurs IA — Simon Academy 360°" }] }),
});

function AgentsPage() {
  const { agents, tasks, usage, scopes } = Route.useLoaderData();
  const router = useRouter();
  const run = useServerFn(runAgentTask);
  const decide = useServerFn(updateAgentTask);

  return (
    <div className="mx-auto max-w-[1180px] px-4 pt-8 sm:px-8 sm:pt-10">
      <p className="text-[10.5px] font-semibold uppercase tracking-[0.28em] text-gold/70">Mes collaborateurs IA</p>
      <h1 className="mt-2 font-display text-[clamp(1.7rem,3.6vw,2.4rem)] text-ivory">
        Une équipe qui ne dort jamais.
      </h1>
      <p className="mt-2 max-w-2xl text-[13.5px] leading-relaxed text-mist/55">
        Chaque agent prépare un dossier prêt à valider. Aucune publication, aucun envoi et aucun
        paiement ne se déclenche sans votre approbation explicite.
      </p>
      {usage && (
        <p className="mt-2 text-[11px] text-mist/40">
          {usage.used} / {usage.limit} générations aujourd'hui
        </p>
      )}

      <div className="mt-7">
        <AgentGrid
          agents={agents}
          scopes={scopes}
          onRun={async (agentKey, request) => {
            const res = await run({ data: { agentKey, request } });
            router.invalidate();
            return res.task ?? res;
          }}
        />
      </div>

      <h2 className="mt-12 font-display text-xl text-ivory">Dossiers en cours</h2>
      <div className="mt-4 space-y-3">
        {tasks.length === 0 && (
          <p className="rounded-2xl border border-dashed border-white/15 p-8 text-center text-[12.5px] text-mist/45">
            Aucun dossier pour l'instant. Confiez une mission à un agent ci-dessus.
          </p>
        )}
        {tasks.map((t) => (
          <div key={t.id} className="rounded-2xl border border-white/10 bg-forest-900/50 p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-[0.14em] text-gold/60">{t.agent_name}</p>
                <p className="mt-1 font-display text-[15px] text-ivory">{t.title}</p>
                <p className="mt-1 flex items-center gap-1.5 text-[10.5px] text-mist/35">
                  <Clock className="h-3 w-3" /> {shortDate(t.created_date)} · {t.status}
                </p>
                {t.data_used?.length > 0 && (
                  <p className="mt-1 text-[10.5px] text-mist/40">
                    Données mobilisées : {t.data_used.join(" · ")}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => decide({ data: { id: t.id, status: "approuvé" } }).then(() => router.invalidate())}
                  className="flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1.5 text-[11px] font-semibold text-emerald-300"
                >
                  <Check className="h-3.5 w-3.5" /> Approuver
                </button>
                <button
                  onClick={() => decide({ data: { id: t.id, status: "refusé" } }).then(() => router.invalidate())}
                  className="flex items-center gap-1.5 rounded-full bg-red-500/10 px-3 py-1.5 text-[11px] font-semibold text-red-300"
                >
                  <X className="h-3.5 w-3.5" /> Refuser
                </button>
                <button
                  onClick={() => decide({ data: { id: t.id, status: "brouillon" } }).then(() => router.invalidate())}
                  className="rounded-full border border-white/15 px-3 py-1.5 text-[11px] text-mist/60"
                >
                  Brouillon
                </button>
              </div>
            </div>
            {t.deliverable && (
              <details className="mt-3">
                <summary className="cursor-pointer text-[11.5px] font-semibold text-gold/80">
                  Voir le dossier consolidé
                </summary>
                <pre className="mt-3 whitespace-pre-wrap rounded-xl border border-white/10 bg-forest-950/60 p-4 font-body text-[12px] leading-relaxed text-mist/70">
                  {t.deliverable}
                </pre>
              </details>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
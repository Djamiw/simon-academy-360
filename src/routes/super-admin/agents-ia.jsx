import { useState } from "react";
import { createFileRoute, useRouter, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Bot, ExternalLink } from "lucide-react";
import { SaCard, SaEmpty, SaSectionTitle } from "@/components/superadmin/SaCard";
import { getAgentsAdmin, setAgentStatus } from "@/lib/superAdminOps";

export const Route = createFileRoute("/super-admin/agents-ia")({
  loader: async () => getAgentsAdmin(),
  head: () => ({ meta: [{ title: "Gestion des agents IA — MentorIA" }] }),
  component: AgentsPage,
});

function AgentsPage() {
  const { agents, academies } = Route.useLoaderData();
  const router = useRouter();
  const toggle = useServerFn(setAgentStatus);
  const [busyId, setBusyId] = useState(null);

  const change = async (agent, status) => {
    setBusyId(agent.id);
    try {
      await toggle({ data: { id: agent.id, status } });
      await router.invalidate();
      toast.success(`« ${agent.name} » ${status === "actif" ? "activé" : "mis en veille"}`);
    } catch (e) {
      toast.error(e?.message ?? "Modification impossible");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-[24px] font-semibold tracking-tight">Gestion des agents IA</h1>
        <p className="mt-1 text-[13px] text-[var(--sa-muted)]">
          Agents IA configurés pour chaque académie. Chaque agent ne voit que les données de son académie ; les
          connaissances et conversations ne sont jamais partagées entre académies.
        </p>
      </div>

      {agents.length === 0 ? (
        <SaEmpty title="Aucun agent IA configuré" hint="Les agents sont créés lors de la création d'une académie." />
      ) : (
        <div className="space-y-5">
          {academies.map((a) => {
            const list = agents.filter((ag) => ag.academy_id === a.id);
            if (list.length === 0) return null;
            return (
              <SaCard key={a.id}>
                <SaSectionTitle
                  title={a.name}
                  subtitle={`${list.length} agent(s) · ${a.enabled_agents.length} modèle(s) sélectionné(s)`}
                  action={
                    <Link
                      to="/super-admin/academies/$academyId"
                      params={{ academyId: a.id }}
                      className="inline-flex items-center gap-1 text-[11.5px] text-[var(--sa-primary-soft)] hover:underline"
                    >
                      Fiche académie <ExternalLink className="h-3 w-3" />
                    </Link>
                  }
                />
                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                  {list.map((ag) => (
                    <div key={ag.id} className="rounded-xl border border-[var(--sa-border)] bg-[var(--sa-surface-2)] p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="flex items-center gap-1.5 text-[13px] font-semibold">
                            <Bot className="h-3.5 w-3.5 text-[var(--sa-primary-soft)]" />
                            {ag.name}
                          </p>
                          <p className="mt-1 line-clamp-2 text-[11.5px] text-[var(--sa-muted)]">{ag.mission}</p>
                        </div>
                      </div>
                      <div className="mt-3 flex items-center justify-between gap-2">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${
                            ag.status === "actif"
                              ? "bg-emerald-500/15 text-emerald-400"
                              : "bg-slate-500/15 text-slate-400"
                          }`}
                        >
                          {ag.status === "actif" ? "Actif" : "En veille"}
                        </span>
                        <button
                          disabled={busyId === ag.id}
                          onClick={() => change(ag, ag.status === "actif" ? "en veille" : "actif")}
                          className="sa-btn sa-btn-ghost !px-2.5 !py-1 !text-[11px]"
                        >
                          {busyId === ag.id ? "…" : ag.status === "actif" ? "Mettre en veille" : "Activer"}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </SaCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
import { createFileRoute } from "@tanstack/react-router";
import { Plug } from "lucide-react";
import { SaCard, SaSectionTitle } from "@/components/superadmin/SaCard";
import { getIntegrationsAdmin } from "@/lib/superAdminOps";

export const Route = createFileRoute("/super-admin/integrations")({
  loader: async () => getIntegrationsAdmin(),
  head: () => ({ meta: [{ title: "Intégrations — MentorIA" }] }),
  component: IntegrationsPage,
});

const STATUS_STYLES = {
  actif: "bg-emerald-500/15 text-emerald-400 border-emerald-500/25",
  "non activé": "bg-slate-500/15 text-slate-400 border-slate-500/25",
  "non configuré": "bg-slate-500/15 text-slate-400 border-slate-500/25",
  "à vérifier": "bg-amber-500/15 text-amber-400 border-amber-500/25",
  aucun: "bg-slate-500/15 text-slate-400 border-slate-500/25",
};

function IntegrationsPage() {
  const { items } = Route.useLoaderData();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-[24px] font-semibold tracking-tight">Intégrations</h1>
        <p className="mt-1 text-[13px] text-[var(--sa-muted)]">
          État réel des services externes reliés à la plateforme. Aucune intégration n'est simulée : un service non
          branché est indiqué comme tel.
        </p>
      </div>

      <SaCard>
        <SaSectionTitle title="Services" subtitle="État vérifié côté serveur à l'ouverture de la page" />
        <div className="divide-y divide-[var(--sa-border)]">
          {items.map((item) => (
            <div key={item.key} className="flex flex-wrap items-start justify-between gap-3 py-3.5">
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 text-[13px] font-semibold">
                  <Plug className="h-3.5 w-3.5 text-[var(--sa-primary-soft)]" />
                  {item.name}
                </p>
                <p className="mt-1 max-w-2xl text-[11.5px] text-[var(--sa-muted)]">{item.detail}</p>
              </div>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[10.5px] font-semibold ${
                  STATUS_STYLES[item.status] ?? STATUS_STYLES["aucun"]
                }`}
              >
                {item.status}
              </span>
            </div>
          ))}
        </div>
      </SaCard>
    </div>
  );
}
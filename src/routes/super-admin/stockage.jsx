import { createFileRoute } from "@tanstack/react-router";
import { HardDrive, Cpu } from "lucide-react";
import KpiCard from "@/components/superadmin/KpiCard";
import { SaCard, SaEmpty } from "@/components/superadmin/SaCard";
import { getStorageAdmin } from "@/lib/superAdminOps";

export const Route = createFileRoute("/super-admin/stockage")({
  loader: async () => getStorageAdmin(),
  head: () => ({ meta: [{ title: "Stockage et ressources — MentorIA" }] }),
  component: StoragePage,
});

function StoragePage() {
  const { rows, total_quota } = Route.useLoaderData();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-[24px] font-semibold tracking-tight">Stockage et ressources</h1>
        <p className="mt-1 text-[13px] text-[var(--sa-muted)]">
          Quotas contractuels de stockage et de consommation IA par académie. La consommation réelle de stockage n'est pas
          mesurable depuis cette interface : elle n'est donc jamais affichée comme un chiffre inventé.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <KpiCard icon={HardDrive} label="Quota de stockage cumulé" value={`${total_quota} Go`} hint={`${rows.length} académie(s)`} />
        <KpiCard icon={Cpu} label="Stockage réellement utilisé" value="Non mesuré" hint="Mesure non disponible" tone="warn" />
        <KpiCard icon={HardDrive} label="Académies avec quota défini" value={rows.filter((r) => r.storage_quota > 0).length} tone="blue" />
      </div>

      {rows.length === 0 ? (
        <SaEmpty title="Aucune académie" hint="Les quotas de stockage apparaîtront ici." />
      ) : (
        <SaCard className="!p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left text-[12px]">
              <thead className="border-b border-[var(--sa-border)] text-[10.5px] uppercase tracking-wider text-[var(--sa-muted)]">
                <tr>
                  <th className="px-4 py-3">Académie</th>
                  <th className="px-4 py-3">Statut</th>
                  <th className="px-4 py-3">Quota de stockage</th>
                  <th className="px-4 py-3">Quota IA mensuel</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--sa-border)]">
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-2.5 font-medium">{r.name}</td>
                    <td className="px-4 py-2.5 text-[var(--sa-muted)]">{r.status}</td>
                    <td className="px-4 py-2.5 font-data">{r.storage_quota} Go</td>
                    <td className="px-4 py-2.5 font-data">{r.ai_monthly_quota} requêtes</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SaCard>
      )}
    </div>
  );
}
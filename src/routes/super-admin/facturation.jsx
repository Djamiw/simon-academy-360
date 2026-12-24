import { createFileRoute } from "@tanstack/react-router";
import { FileText, Wallet, AlertTriangle, Clock } from "lucide-react";
import KpiCard from "@/components/superadmin/KpiCard";
import { SaCard, SaEmpty } from "@/components/superadmin/SaCard";
import { getBillingAdmin } from "@/lib/superAdminOps";
import { fcfa, shortDate } from "@/lib/format";

export const Route = createFileRoute("/super-admin/facturation")({
  loader: async () => getBillingAdmin(),
  head: () => ({ meta: [{ title: "Facturation — MentorIA" }] }),
  component: BillingPage,
});

const SUB_STATUS = {
  brouillon: { label: "Brouillon", cls: "bg-slate-500/15 text-slate-400" },
  essai: { label: "Essai gratuit", cls: "bg-amber-500/15 text-amber-400" },
  active: { label: "Facturé", cls: "bg-emerald-500/15 text-emerald-400" },
  retard: { label: "Impayé", cls: "bg-red-500/15 text-red-400" },
  suspendue: { label: "Suspendu", cls: "bg-amber-500/15 text-amber-400" },
  archivée: { label: "Archivé", cls: "bg-slate-500/15 text-slate-400" },
};

function BillingPage() {
  const { rows, finance, expiring } = Route.useLoaderData();
  const active = rows.filter((r) => r.status === "active");
  const late = rows.filter((r) => r.status === "retard");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-[24px] font-semibold tracking-tight">Facturation</h1>
        <p className="mt-1 text-[13px] text-[var(--sa-muted)]">
          Abonnements facturés aux académies par MentorIA. Aucune facture n'est émise ni encaissée automatiquement :
          les montants reflètent l'état des abonnements enregistrés.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard icon={FileText} label="Montants facturés" value={fcfa(finance.billed)} hint={`${active.length} abonnement(s) facturé(s)`} />
        <KpiCard icon={Wallet} label="Montants encaissés" value={fcfa(finance.collected)} tone="success" hint="Hors impayés" />
        <KpiCard icon={AlertTriangle} label="Impayés" value={fcfa(finance.unpaid_amount)} tone="danger" hint={`${late.length} abonnement(s) en retard`} />
        <KpiCard icon={Clock} label="Échéances (30 j)" value={expiring.length} tone="warn" hint="Renouvellements et fins d'essai" />
      </div>

      {rows.length === 0 ? (
        <SaEmpty title="Aucun abonnement enregistré" hint="Créez une académie pour générer un abonnement." />
      ) : (
        <SaCard className="!p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-[12px]">
              <thead className="border-b border-[var(--sa-border)] text-[10.5px] uppercase tracking-wider text-[var(--sa-muted)]">
                <tr>
                  <th className="px-4 py-3">Académie</th>
                  <th className="px-4 py-3">Formule</th>
                  <th className="px-4 py-3">Cycle</th>
                  <th className="px-4 py-3">Montant</th>
                  <th className="px-4 py-3">Remise</th>
                  <th className="px-4 py-3">Statut</th>
                  <th className="px-4 py-3">Début</th>
                  <th className="px-4 py-3">Échéance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--sa-border)]">
                {rows.map((r) => {
                  const st = SUB_STATUS[r.status] ?? { label: r.status, cls: "bg-slate-500/15 text-slate-400" };
                  return (
                    <tr key={r.id}>
                      <td className="px-4 py-2.5 font-medium">{r.academy_name}</td>
                      <td className="px-4 py-2.5">{r.plan_name}</td>
                      <td className="px-4 py-2.5">{r.billing_cycle === "annuel" ? "Annuel" : "Mensuel"}</td>
                      <td className="px-4 py-2.5 font-data">{fcfa(r.amount_fcfa)}</td>
                      <td className="px-4 py-2.5 font-data">{r.discount_percent ? `${r.discount_percent} %` : "—"}</td>
                      <td className="px-4 py-2.5">
                        <span className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${st.cls}`}>{st.label}</span>
                      </td>
                      <td className="px-4 py-2.5 text-[var(--sa-muted)]">{shortDate(r.started_at)}</td>
                      <td className="px-4 py-2.5 text-[var(--sa-muted)]">{shortDate(r.renewal_date)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </SaCard>
      )}
    </div>
  );
}
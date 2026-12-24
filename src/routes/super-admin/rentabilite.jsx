import { createFileRoute } from "@tanstack/react-router";
import { SaCard, SaEmpty, SaSectionTitle } from "@/components/superadmin/SaCard";
import { getProfitabilityAdmin } from "@/lib/superAdminOps";
import { fcfa } from "@/lib/format";

export const Route = createFileRoute("/super-admin/rentabilite")({
  loader: async () => getProfitabilityAdmin(),
  head: () => ({ meta: [{ title: "Rentabilité par client — MentorIA" }] }),
  component: ProfitabilityPage,
});

function ProfitabilityPage() {
  const { rows, finance, byPlan } = Route.useLoaderData();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-[24px] font-semibold tracking-tight">Rentabilité par client</h1>
        <p className="mt-1 text-[13px] text-[var(--sa-muted)]">
          Revenu récurrent de chaque académie et marge estimée. Le coût réel par client n'étant pas accessible, la marge
          reste « Non renseigné » tant qu'aucun coût n'est saisi dans Dépenses.
        </p>
      </div>

      <SaCard>
        <SaSectionTitle title="Synthèse par formule" subtitle="Revenus récurrents par offre commerciale" />
        {byPlan.length === 0 ? (
          <p className="text-[12px] text-[var(--sa-muted)]">Aucune donnée d'abonnement.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {byPlan.map((p) => (
              <div key={p.plan} className="rounded-xl border border-[var(--sa-border)] bg-[var(--sa-surface-2)] p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--sa-muted)]">{p.plan}</p>
                <p className="mt-1.5 font-data text-[20px] font-semibold">{fcfa(p.mrr)}</p>
                <p className="mt-1 text-[11px] text-[var(--sa-muted)]">
                  {p.clients} client(s) · {p.students} étudiant(s)
                </p>
              </div>
            ))}
          </div>
        )}
      </SaCard>

      {rows.length === 0 ? (
        <SaEmpty title="Aucune académie" hint="La rentabilité s'affichera dès qu'une académie existera." />
      ) : (
        <SaCard className="!p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-[12px]">
              <thead className="border-b border-[var(--sa-border)] text-[10.5px] uppercase tracking-wider text-[var(--sa-muted)]">
                <tr>
                  <th className="px-4 py-3">Académie</th>
                  <th className="px-4 py-3">Formule</th>
                  <th className="px-4 py-3">Statut</th>
                  <th className="px-4 py-3">Étudiants</th>
                  <th className="px-4 py-3">Requêtes IA</th>
                  <th className="px-4 py-3">MRR</th>
                  <th className="px-4 py-3">Coût estimé</th>
                  <th className="px-4 py-3">Marge</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--sa-border)]">
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-2.5 font-medium">{r.name}</td>
                    <td className="px-4 py-2.5">{r.plan_name}</td>
                    <td className="px-4 py-2.5 text-[var(--sa-muted)]">{r.status}</td>
                    <td className="px-4 py-2.5 font-data">{r.students}</td>
                    <td className="px-4 py-2.5 font-data">{r.ai_used}</td>
                    <td className="px-4 py-2.5 font-data">{fcfa(r.mrr)}</td>
                    <td className="px-4 py-2.5 font-data text-[var(--sa-muted)]">
                      {r.estimated_cost !== null ? fcfa(r.estimated_cost) : "Non renseigné"}
                    </td>
                    <td className="px-4 py-2.5 font-data">
                      {r.estimated_cost !== null ? fcfa(r.mrr - r.estimated_cost) : "Non renseigné"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SaCard>
      )}

      <SaCard>
        <p className="text-[12px] text-[var(--sa-muted)]">
          Marge mensuelle globale estimée :{" "}
          <span className="font-data font-semibold text-[var(--sa-text)]">
            {finance.margin_month !== null ? fcfa(finance.margin_month) : "Non disponible"}
          </span>
          {finance.margin_rate !== null ? ` (${finance.margin_rate} % du MRR)` : " — coûts opérationnels non renseignés"}
        </p>
      </SaCard>
    </div>
  );
}
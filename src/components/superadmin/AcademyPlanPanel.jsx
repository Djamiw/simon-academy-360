import { useState } from "react";
import { SaCard, SaSectionTitle } from "@/components/superadmin/SaCard";
import { TSelect, TInput, SaveBar } from "@/components/superadmin/fields";
import { fcfa, shortDate } from "@/lib/format";

// Abonnement d'une académie : formule, cycle, essai, remise et historique.
// Aucune transaction réelle n'est effectuée.
export default function AcademyPlanPanel({ academy, plans, subscriptions, onAssign, saving }) {
  const [form, setForm] = useState({
    planId: plans.find((p) => p.code === academy.subscription_plan)?.id ?? plans[0]?.id ?? "",
    billing_cycle: academy.billing_cycle ?? "mensuel",
    trial_days: 0,
    discount_percent: academy.discount_percent ?? 0,
    notes: "",
  });
  const [dirty, setDirty] = useState(false);
  const set = (key) => (value) => {
    setForm((f) => ({ ...f, [key]: value }));
    setDirty(true);
  };
  const plan = plans.find((p) => p.id === form.planId);
  const price = plan ? (form.billing_cycle === "annuel" ? plan.yearly_price_fcfa : plan.monthly_price_fcfa) : 0;
  const net = Math.round(price * (1 - (Number(form.discount_percent) || 0) / 100));

  return (
    <div className="space-y-4">
      <SaCard>
        <SaSectionTitle title="Abonnement" subtitle="Formule, cycle de facturation et période d'essai — aucun paiement réel" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <TSelect
            label="Formule"
            value={form.planId}
            onChange={set("planId")}
            options={plans.map((p) => ({ value: p.id, label: `${p.name} — ${fcfa(p.monthly_price_fcfa)}/mois` }))}
          />
          <TSelect
            label="Cycle"
            value={form.billing_cycle}
            onChange={set("billing_cycle")}
            options={[
              { value: "mensuel", label: "Mensuel" },
              { value: "annuel", label: "Annuel" },
            ]}
          />
          <TInput label="Jours d'essai" type="number" value={form.trial_days} onChange={(v) => set("trial_days")(Number(v) || 0)} />
          <TInput label="Remise (%)" type="number" value={form.discount_percent} onChange={(v) => set("discount_percent")(Number(v) || 0)} />
        </div>
        <div className="mt-4 rounded-xl border border-[var(--sa-border)] bg-[var(--sa-surface-2)] px-4 py-3 text-[12px]">
          Montant {form.billing_cycle === "annuel" ? "annuel" : "mensuel"} facturé :{" "}
          <span className="font-data font-semibold">{fcfa(net)}</span>
          {plan && (
            <span className="text-[var(--sa-muted)]">
              {" "}· {plan.max_students} étudiants · {plan.max_collaborators} collaborateurs · {plan.ai_quota} requêtes IA · {plan.storage_quota} Go
            </span>
          )}
        </div>
        <SaveBar
          dirty={dirty}
          saving={saving}
          label="Appliquer le nouvel abonnement"
          onSave={() => onAssign({ ...form, academyId: academy.id }, () => setDirty(false))}
        />
      </SaCard>

      <SaCard>
        <SaSectionTitle title="Historique des abonnements" subtitle="Chaque modification conserve l'abonnement précédent" />
        {subscriptions.length === 0 ? (
          <p className="text-[12.5px] text-[var(--sa-muted)]">Aucun abonnement enregistré pour cette académie.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-[12px]">
              <thead className="border-b border-[var(--sa-border)] text-[10.5px] uppercase tracking-wider text-[var(--sa-muted)]">
                <tr>
                  <th className="py-2 pr-3">Formule</th>
                  <th className="py-2 pr-3">Cycle</th>
                  <th className="py-2 pr-3">Montant</th>
                  <th className="py-2 pr-3">Statut</th>
                  <th className="py-2 pr-3">Début</th>
                  <th className="py-2 pr-3">Échéance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--sa-border)]">
                {subscriptions.map((s) => (
                  <tr key={s.id}>
                    <td className="py-2 pr-3 font-medium">{s.plan_name}</td>
                    <td className="py-2 pr-3 text-[var(--sa-muted)]">{s.billing_cycle}</td>
                    <td className="py-2 pr-3 font-data">{fcfa(s.amount_fcfa)}</td>
                    <td className="py-2 pr-3">{s.status}</td>
                    <td className="py-2 pr-3 text-[var(--sa-muted)]">{shortDate(s.started_at)}</td>
                    <td className="py-2 pr-3 text-[var(--sa-muted)]">{shortDate(s.renewal_date || s.trial_end_date)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SaCard>
    </div>
  );
}
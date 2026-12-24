import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Repeat } from "lucide-react";
import { SaCard, SaSectionTitle } from "@/components/superadmin/SaCard";
import { TSelect, TInput, Field } from "@/components/superadmin/fields";
import { assignSubscription, listSubscriptionsAdmin } from "@/lib/superAdmin";
import { fcfa, shortDate } from "@/lib/format";

export const Route = createFileRoute("/super-admin/abonnements")({
  loader: async () => listSubscriptionsAdmin(),
  head: () => ({ meta: [{ title: "Abonnements — MentorIA" }] }),
  component: SubscriptionsPage,
});

const monthly = (s) => {
  const net = (Number(s.amount_fcfa) || 0) * (1 - (Number(s.discount_percent) || 0) / 100);
  return s.billing_cycle === "annuel" ? net / 12 : net;
};

function SubscriptionsPage() {
  const initial = Route.useLoaderData();
  const fetchAll = useServerFn(listSubscriptionsAdmin);
  const assign = useServerFn(assignSubscription);

  const [data, setData] = useState(initial);
  const [filter, setFilter] = useState("");
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    academyId: initial.academies[0]?.id ?? "",
    planId: initial.plans[0]?.id ?? "",
    billing_cycle: "mensuel",
    trial_days: 0,
    discount_percent: 0,
    notes: "",
  });
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));

  const refresh = async () => setData(await fetchAll());
  const active = data.rows.filter((r) => r.status === "active");
  const mrr = Math.round(active.reduce((s, r) => s + monthly(r), 0));
  const rows = filter ? data.rows.filter((r) => r.status === filter) : data.rows;

  const submit = async () => {
    if (!form.academyId || !form.planId) {
      toast.error("Sélectionnez une académie et une offre");
      return;
    }
    setSaving(true);
    try {
      await assign({
        data: {
          academyId: form.academyId,
          planId: form.planId,
          billing_cycle: form.billing_cycle,
          trial_days: Number(form.trial_days) || 0,
          discount_percent: Number(form.discount_percent) || 0,
          notes: form.notes,
        },
      });
      await refresh();
      toast.success("Abonnement appliqué (aucune facturation réelle)");
    } catch (e) {
      toast.error(e?.message ?? "Opération impossible");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-[24px] font-semibold tracking-tight">Abonnements</h1>
        <p className="mt-1 text-[13px] text-[var(--sa-muted)]">
          Abonnements des académies clientes — historique conservé à chaque changement de formule.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <SaCard className="!p-4">
          <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--sa-muted)]">Abonnements actifs</p>
          <p className="mt-1.5 font-data text-[22px] font-semibold">{active.length}</p>
        </SaCard>
        <SaCard className="!p-4">
          <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--sa-muted)]">MRR (annuel normalisé /12)</p>
          <p className="mt-1.5 font-data text-[22px] font-semibold">{fcfa(mrr)}</p>
        </SaCard>
        <SaCard className="!p-4">
          <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--sa-muted)]">En retard de paiement</p>
          <p className="mt-1.5 font-data text-[22px] font-semibold">{data.rows.filter((r) => r.status === "retard").length}</p>
        </SaCard>
      </div>

      <SaCard>
        <SaSectionTitle title="Changer l'abonnement d'une académie" subtitle="Nouvelle formule, cycle, essai et remise — aucune transaction réelle" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <TSelect
            label="Académie"
            value={form.academyId}
            onChange={set("academyId")}
            options={data.academies.map((a) => ({ value: a.id, label: a.name }))}
          />
          <TSelect
            label="Offre"
            value={form.planId}
            onChange={set("planId")}
            options={data.plans.map((p) => ({ value: p.id, label: `${p.name} — ${fcfa(p.monthly_price_fcfa)}/mois` }))}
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
          <div className="sm:col-span-2 lg:col-span-4">
            <Field label="Note interne"><input className="sa-input" value={form.notes} onChange={(e) => set("notes")(e.target.value)} /></Field>
          </div>
          <div className="flex items-end">
            <button onClick={submit} disabled={saving} className="sa-btn sa-btn-primary w-full">
              <Repeat className="h-4 w-4" /> {saving ? "Application…" : "Appliquer"}
            </button>
          </div>
        </div>
      </SaCard>

      <SaCard className="!p-0">
        <div className="flex flex-wrap items-center justify-between gap-2 p-4">
          <p className="text-[13px] font-semibold">Historique des abonnements</p>
          <select value={filter} onChange={(e) => setFilter(e.target.value)} className="sa-input !w-auto">
            <option value="">Tous les statuts</option>
            {["active", "essai", "retard", "brouillon", "suspendue", "archivée"].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-[12px]">
            <thead className="border-y border-[var(--sa-border)] text-[10.5px] uppercase tracking-wider text-[var(--sa-muted)]">
              <tr>
                <th className="px-4 py-2.5">Académie</th>
                <th className="px-4 py-2.5">Formule</th>
                <th className="px-4 py-2.5">Cycle</th>
                <th className="px-4 py-2.5">Montant</th>
                <th className="px-4 py-2.5">Statut</th>
                <th className="px-4 py-2.5">Début</th>
                <th className="px-4 py-2.5">Échéance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--sa-border)]">
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-2.5 font-medium">{r.academy_name}</td>
                  <td className="px-4 py-2.5">{r.plan_name}</td>
                  <td className="px-4 py-2.5 text-[var(--sa-muted)]">{r.billing_cycle}</td>
                  <td className="px-4 py-2.5 font-data">{fcfa(r.amount_fcfa)}</td>
                  <td className="px-4 py-2.5">{r.status}</td>
                  <td className="px-4 py-2.5 text-[var(--sa-muted)]">{shortDate(r.started_at)}</td>
                  <td className="px-4 py-2.5 text-[var(--sa-muted)]">{shortDate(r.renewal_date || r.trial_end_date)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SaCard>
    </div>
  );
}
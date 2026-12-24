import { Check } from "lucide-react";
import { TSelect, TInput } from "@/components/superadmin/fields";
import { fcfa, shortDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export default function StepPlan({ form, set, plans }) {
  const plan = plans.find((p) => p.code === form.subscription_plan) ?? null;
  const price = plan ? (form.billing_cycle === "annuel" ? plan.yearly_price_fcfa : plan.monthly_price_fcfa) : 0;
  const discount = Number(form.discount_percent) || 0;
  const net = Math.round(price * (1 - discount / 100));
  const trialDays = Number(form.trial_days) || 0;
  const renewal = new Date(Date.now() + (trialDays > 0 ? trialDays : form.billing_cycle === "annuel" ? 365 : 30) * 864e5);

  const choosePlan = (p) => {
    set("subscription_plan")(p.code);
    set("max_students")(p.max_students);
    set("max_collaborators")(p.max_collaborators);
    set("ai_monthly_quota")(p.ai_quota);
    set("storage_quota")(p.storage_quota);
    set("setup_fee_fcfa")(p.setup_fee_fcfa ?? 0);
    set("trial_days")(p.trial_days ?? 14);
    // Retire les modules qui ne sont plus inclus dans la nouvelle formule.
    const allowed = new Set(p.modules ?? []);
    set("enabled_features")((form.enabled_features ?? []).filter((k) => allowed.has(k)));
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-3 md:grid-cols-3">
        {plans.map((p) => {
          const active = form.subscription_plan === p.code;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => choosePlan(p)}
              className={cn(
                "sa-card relative p-4 text-left transition-all",
                active ? "border-[var(--sa-primary)] shadow-[0_0_0_3px_rgba(124,58,237,0.18)]" : "hover:border-[var(--sa-border-strong)]"
              )}
            >
              {active && (
                <span className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--sa-primary)] text-white">
                  <Check className="h-3 w-3" />
                </span>
              )}
              <p className="text-[13px] font-semibold">{p.name}</p>
              <p className="mt-1 font-data text-[20px] font-semibold">{fcfa(p.monthly_price_fcfa)}<span className="text-[11px] font-normal text-[var(--sa-muted)]">/mois</span></p>
              <p className="mt-1 text-[11px] text-[var(--sa-muted)]">{fcfa(p.yearly_price_fcfa)}/an</p>
              <ul className="mt-3 space-y-1 text-[11px] text-[var(--sa-muted)]">
                <li>{p.max_students} étudiants actifs</li>
                <li>{p.max_collaborators} collaborateurs</li>
                <li>{p.ai_quota} requêtes IA / mois</li>
                <li>{p.storage_quota} Go de stockage</li>
                <li>{p.modules?.length ?? 0} modules</li>
              </ul>
            </button>
          );
        })}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <TSelect
          label="Facturation"
          value={form.billing_cycle}
          onChange={set("billing_cycle")}
          options={[
            { value: "mensuel", label: "Mensuelle" },
            { value: "annuel", label: "Annuelle" },
          ]}
        />
        <TInput label="Période d'essai (jours)" type="number" value={form.trial_days} onChange={(v) => set("trial_days")(Number(v) || 0)} />
        <TInput label="Frais de mise en service (FCFA)" type="number" value={form.setup_fee_fcfa} onChange={(v) => set("setup_fee_fcfa")(Number(v) || 0)} />
        <TInput label="Réduction (%)" type="number" value={form.discount_percent} onChange={(v) => set("discount_percent")(Number(v) || 0)} />
        <TInput label="Étudiants max." type="number" value={form.max_students} onChange={(v) => set("max_students")(Number(v) || 0)} />
        <TInput label="Collaborateurs max." type="number" value={form.max_collaborators} onChange={(v) => set("max_collaborators")(Number(v) || 0)} />
        <TInput label="Quota IA mensuel" type="number" value={form.ai_monthly_quota} onChange={(v) => set("ai_monthly_quota")(Number(v) || 0)} />
        <TInput label="Quota de stockage (Go)" type="number" value={form.storage_quota} onChange={(v) => set("storage_quota")(Number(v) || 0)} />
      </div>

      <div className="rounded-xl border border-[var(--sa-border)] bg-[var(--sa-surface-2)] px-4 py-3 text-[12px]">
        <p>
          Montant facturé ({form.billing_cycle === "annuel" ? "annuel" : "mensuel"}) :{" "}
          <span className="font-data font-semibold">{fcfa(net)}</span>
          {discount > 0 && <span className="text-[var(--sa-muted)]"> (remise {discount} %)</span>}
        </p>
        <p className="mt-1 text-[var(--sa-muted)]">
          {trialDays > 0 ? `Période d'essai de ${trialDays} jour(s) — fin d'essai le ${shortDate(renewal.toISOString())}.` : `Premier renouvellement prévu le ${shortDate(renewal.toISOString())}.`}{" "}
          Aucune transaction réelle n'est déclenchée pendant cette phase.
        </p>
      </div>
    </div>
  );
}
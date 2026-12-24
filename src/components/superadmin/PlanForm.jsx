import { useState } from "react";
import { Check } from "lucide-react";
import { SaCard, SaSectionTitle, SaSwitch } from "@/components/superadmin/SaCard";
import { TInput, TArea, SaveBar, Field } from "@/components/superadmin/fields";
import { cn } from "@/lib/utils";

// Éditeur d'une offre tarifaire (formule standard ou personnalisée).
export default function PlanForm({ plan, modules, onSave, onCancel, saving }) {
  const [form, setForm] = useState({
    id: plan?.id,
    code: plan?.code ?? "",
    name: plan?.name ?? "",
    description: plan?.description ?? "",
    monthly_price_fcfa: plan?.monthly_price_fcfa ?? 0,
    yearly_price_fcfa: plan?.yearly_price_fcfa ?? 0,
    setup_fee_fcfa: plan?.setup_fee_fcfa ?? 0,
    trial_days: plan?.trial_days ?? 14,
    max_students: plan?.max_students ?? 100,
    max_collaborators: plan?.max_collaborators ?? 2,
    ai_quota: plan?.ai_quota ?? 300,
    storage_quota: plan?.storage_quota ?? 2,
    highlights: (plan?.highlights ?? []).join(", "),
    modules: plan?.modules ?? [],
    is_active: plan?.is_active ?? true,
    is_custom: plan?.is_custom ?? !plan,
    order: plan?.order ?? 9,
  });
  const [dirty, setDirty] = useState(!plan);

  const set = (key) => (value) => {
    setForm((f) => ({ ...f, [key]: value }));
    setDirty(true);
  };
  const num = (key) => (value) => set(key)(Number(value) || 0);
  const toggleModule = (key, next) => {
    setForm((f) => ({
      ...f,
      modules: next ? [...new Set([...f.modules, key])] : f.modules.filter((k) => k !== key),
    }));
    setDirty(true);
  };

  const save = () =>
    onSave(
      {
        ...form,
        highlights: form.highlights.split(",").map((s) => s.trim()).filter(Boolean),
      },
      () => setDirty(false)
    );

  return (
    <SaCard>
      <SaSectionTitle
        title={plan ? `Modifier l'offre « ${plan.name} »` : "Nouvelle formule personnalisée"}
        subtitle="Tous les prix et quotas sont librement configurables. Aucune transaction réelle."
        action={onCancel && <button onClick={onCancel} className="sa-btn sa-btn-ghost !py-1.5 !text-[11.5px]">Fermer</button>}
      />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <TInput label="Nom de l'offre" value={form.name} onChange={set("name")} />
        <TInput label="Code (unique)" value={form.code} onChange={set("code")} hint="Ex. : essentiel, pro, premium" />
        <TInput label="Prix mensuel (FCFA)" type="number" value={form.monthly_price_fcfa} onChange={num("monthly_price_fcfa")} />
        <TInput label="Prix annuel (FCFA)" type="number" value={form.yearly_price_fcfa} onChange={num("yearly_price_fcfa")} />
        <TInput label="Frais de mise en service (FCFA)" type="number" value={form.setup_fee_fcfa} onChange={num("setup_fee_fcfa")} />
        <TInput label="Essai (jours)" type="number" value={form.trial_days} onChange={num("trial_days")} />
        <TInput label="Étudiants max." type="number" value={form.max_students} onChange={num("max_students")} />
        <TInput label="Collaborateurs max." type="number" value={form.max_collaborators} onChange={num("max_collaborators")} />
        <TInput label="Quota IA (requêtes/mois)" type="number" value={form.ai_quota} onChange={num("ai_quota")} />
        <TInput label="Stockage (Go)" type="number" value={form.storage_quota} onChange={num("storage_quota")} />
        <TInput label="Ordre d'affichage" type="number" value={form.order} onChange={num("order")} />
        <Field label="Offre active">
          <div className="flex h-9 items-center gap-2">
            <SaSwitch checked={form.is_active} onChange={set("is_active")} />
            <span className="text-[11.5px] text-[var(--sa-muted)]">{form.is_active ? "Proposée" : "Masquée"}</span>
          </div>
        </Field>
        <div className="sm:col-span-2">
          <TArea label="Description" value={form.description} onChange={set("description")} rows={2} />
        </div>
        <div className="sm:col-span-2">
          <TInput label="Points forts (séparés par des virgules)" value={form.highlights} onChange={set("highlights")} />
        </div>
      </div>

      <div className="mt-5">
        <p className="sa-label">Modules inclus ({form.modules.length})</p>
        <div className="flex flex-wrap gap-1.5">
          {modules.map((m) => {
            const on = form.modules.includes(m.key);
            return (
              <button
                key={m.key}
                type="button"
                onClick={() => toggleModule(m.key, !on)}
                className={cn(
                  "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] transition-colors",
                  on
                    ? "border-[var(--sa-primary)]/50 bg-[var(--sa-primary)]/15 text-[var(--sa-text)]"
                    : "border-[var(--sa-border)] text-[var(--sa-muted)] hover:border-[var(--sa-border-strong)]"
                )}
              >
                {on && <Check className="h-3 w-3 text-[var(--sa-success)]" />}
                {m.label}
              </button>
            );
          })}
        </div>
      </div>

      <SaveBar dirty={dirty} saving={saving} onSave={save} label="Enregistrer l'offre" />
    </SaCard>
  );
}
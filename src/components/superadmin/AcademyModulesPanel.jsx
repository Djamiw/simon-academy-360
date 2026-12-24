import { useState } from "react";
import { Lock, AlertCircle } from "lucide-react";
import { SaCard, SaSectionTitle, SaSwitch } from "@/components/superadmin/SaCard";
import { TInput, SaveBar } from "@/components/superadmin/fields";

// Modules activables et quotas d'une académie. Un module hors formule est
// verrouillé ; les dépendances techniques sont signalées et appliquées.
export default function AcademyModulesPanel({ academy, plans, modules, onSave, saving }) {
  const plan = plans.find((p) => p.code === academy.subscription_plan);
  const allowed = plan ? new Set(plan.modules ?? []) : null;
  const [features, setFeatures] = useState(academy.enabled_features ?? []);
  const [quotas, setQuotas] = useState({
    max_students: academy.max_students ?? 0,
    max_collaborators: academy.max_collaborators ?? 0,
    ai_monthly_quota: academy.ai_monthly_quota ?? 0,
    storage_quota: academy.storage_quota ?? 0,
  });
  const [dirty, setDirty] = useState(false);

  const toggle = (mod, next) => {
    let set = new Set(features);
    if (next) {
      set.add(mod.key);
      (mod.requires ?? []).forEach((r) => set.add(r));
    } else {
      set.delete(mod.key);
      modules.forEach((other) => {
        if ((other.requires ?? []).includes(mod.key) && set.has(other.key)) set.delete(other.key);
      });
    }
    setFeatures(Array.from(set));
    setDirty(true);
  };

  const setQuota = (key) => (value) => {
    setQuotas((q) => ({ ...q, [key]: Number(value) || 0 }));
    setDirty(true);
  };

  return (
    <div className="space-y-4">
      <SaCard>
        <SaSectionTitle
          title="Modules et fonctionnalités"
          subtitle={plan ? `Formule ${plan.name} — ${plan.modules?.length ?? 0} module(s) inclus` : "Aucune formule active : tous les modules sont accessibles"}
        />
        <div className="grid gap-2 sm:grid-cols-2">
          {modules.map((mod) => {
            const included = !allowed || allowed.has(mod.key);
            const on = features.includes(mod.key);
            return (
              <div
                key={mod.key}
                className={`flex items-start justify-between gap-3 rounded-xl border px-3.5 py-3 transition-colors ${
                  on && included ? "border-[var(--sa-primary)]/40 bg-[var(--sa-primary)]/5" : "border-[var(--sa-border)]"
                } ${!included ? "opacity-55" : ""}`}
              >
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-[12.5px] font-semibold">
                    {mod.label}
                    {!included && <Lock className="h-3 w-3 text-[var(--sa-muted)]" />}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-snug text-[var(--sa-muted)]">{mod.description}</p>
                  {mod.requires?.length > 0 && (
                    <p className="mt-1 flex items-center gap-1 text-[10px] text-[var(--sa-warn)]">
                      <AlertCircle className="h-3 w-3" /> Nécessite : {mod.requires.join(", ")}
                    </p>
                  )}
                  {!included && <p className="mt-1 text-[10px] text-[var(--sa-muted)]">Non inclus dans la formule {plan?.name}</p>}
                </div>
                <SaSwitch checked={on} disabled={!included} onChange={(v) => toggle(mod, v)} />
              </div>
            );
          })}
        </div>
      </SaCard>

      <SaCard>
        <SaSectionTitle title="Quotas" subtitle="Limites contractuelles de l'académie" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <TInput label="Étudiants max." type="number" value={quotas.max_students} onChange={setQuota("max_students")} />
          <TInput label="Collaborateurs max." type="number" value={quotas.max_collaborators} onChange={setQuota("max_collaborators")} />
          <TInput label="Quota IA mensuel (requêtes)" type="number" value={quotas.ai_monthly_quota} onChange={setQuota("ai_monthly_quota")} />
          <TInput label="Stockage (Go)" type="number" value={quotas.storage_quota} onChange={setQuota("storage_quota")} />
        </div>
        <SaveBar dirty={dirty} saving={saving} onSave={() => onSave({ enabled_features: features, ...quotas }, () => setDirty(false))} />
      </SaCard>
    </div>
  );
}
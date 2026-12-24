import { Lock, AlertCircle, Check } from "lucide-react";
import { SaSwitch } from "@/components/superadmin/SaCard";
import { cn } from "@/lib/utils";

// Choix des fonctionnalités : interrupteurs indépendants, verrouillés si le
// module n'est pas inclus dans la formule choisie. Les dépendances sont appliquées.
export default function StepModules({ form, set, modules, plans }) {
  const plan = plans.find((p) => p.code === form.subscription_plan);
  const allowed = plan ? new Set(plan.modules ?? []) : null;
  const features = form.enabled_features ?? [];

  const toggle = (mod, next) => {
    const set_ = new Set(features);
    if (next) {
      set_.add(mod.key);
      (mod.requires ?? []).forEach((r) => set_.add(r));
    } else {
      set_.delete(mod.key);
      modules.forEach((other) => {
        if ((other.requires ?? []).includes(mod.key) && set_.has(other.key)) set_.delete(other.key);
      });
    }
    set("enabled_features")(Array.from(set_));
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[var(--sa-border)] bg-[var(--sa-surface-2)] px-4 py-3 text-[12px]">
        Formule sélectionnée : <strong>{plan?.name ?? "Aucune"}</strong>
        {plan ? ` — ${plan.modules?.length ?? 0} module(s) inclus. Les modules hors formule sont verrouillés.` : " — choisissez une formule à l'étape 5 pour débloquer les modules."}
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {modules.map((mod) => {
          const included = !allowed || allowed.has(mod.key);
          const on = features.includes(mod.key);
          return (
            <div
              key={mod.key}
              className={cn(
                "flex items-start justify-between gap-3 rounded-xl border px-3.5 py-3 transition-colors",
                on && included ? "border-[var(--sa-primary)]/40 bg-[var(--sa-primary)]/5" : "border-[var(--sa-border)]",
                !included && "opacity-55"
              )}
            >
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-[12.5px] font-semibold">
                  {on && included && <Check className="h-3.5 w-3.5 text-[var(--sa-success)]" />}
                  {mod.label}
                  {!included && <Lock className="h-3 w-3 text-[var(--sa-muted)]" />}
                </p>
                <p className="mt-0.5 text-[11px] leading-snug text-[var(--sa-muted)]">{mod.description}</p>
                {mod.requires?.length > 0 && (
                  <p className="mt-1 flex items-center gap-1 text-[10px] text-[var(--sa-warn)]">
                    <AlertCircle className="h-3 w-3" /> Dépendance : {mod.requires.join(", ")}
                  </p>
                )}
                {!included && <p className="mt-1 text-[10px] text-[var(--sa-muted)]">Non inclus dans la formule {plan?.name}</p>}
              </div>
              <SaSwitch checked={on} disabled={!included} onChange={(v) => toggle(mod, v)} />
            </div>
          );
        })}
      </div>
    </div>
  );
}
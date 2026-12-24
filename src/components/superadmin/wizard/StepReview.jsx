import { Check } from "lucide-react";
import { fcfa } from "@/lib/format";

function Block({ title, children, onEdit }) {
  return (
    <div className="rounded-xl border border-[var(--sa-border)] p-4">
      <div className="mb-2 flex items-center justify-between">
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[var(--sa-muted)]">{title}</p>
        {onEdit && (
          <button type="button" onClick={onEdit} className="text-[11px] text-[var(--sa-primary-soft)] hover:underline">
            Modifier
          </button>
        )}
      </div>
      {children}
    </div>
  );
}

const Line = ({ label, value }) => (
  <div className="flex justify-between gap-3 py-0.5 text-[12px]">
    <span className="text-[var(--sa-muted)]">{label}</span>
    <span className="text-right font-medium">{value || "—"}</span>
  </div>
);

export default function StepReview({ form, plans, modules, agents, onEdit }) {
  const plan = plans.find((p) => p.code === form.subscription_plan);
  const featureLabels = (form.enabled_features ?? [])
    .map((k) => modules.find((m) => m.key === k)?.label ?? k);
  const agentNames = (form.enabled_agents ?? []).map((k) => agents.find((a) => a.key === k)?.name ?? k);
  const price = plan ? (form.billing_cycle === "annuel" ? plan.yearly_price_fcfa : plan.monthly_price_fcfa) : 0;
  const net = Math.round(price * (1 - (Number(form.discount_percent) || 0) / 100));

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Block title="Identité visuelle" onEdit={() => onEdit(2)}>
        <div className="flex items-center gap-3">
          {form.logo_url ? (
            <img src={form.logo_url} alt="" className="h-11 w-11 rounded-xl object-cover" />
          ) : (
            <span className="flex h-11 w-11 items-center justify-center rounded-xl text-[14px] font-bold" style={{ background: form.primary_color, color: form.background_color }}>
              {(form.name || "A").slice(0, 1).toUpperCase()}
            </span>
          )}
          <div className="flex gap-1.5">
            {[form.primary_color, form.secondary_color, form.accent_color, form.background_color, form.text_color].map((c, i) => (
              <span key={i} className="h-6 w-6 rounded-full border border-[var(--sa-border)]" style={{ background: c }} title={c} />
            ))}
          </div>
        </div>
        <div className="mt-3">
          <Line label="Slogan" value={form.tagline} />
          <Line label="Typographies" value={`${form.heading_font} / ${form.body_font}`} />
        </div>
      </Block>

      <Block title="Informations générales" onEdit={() => onEdit(1)}>
        <Line label="Nom" value={form.name} />
        <Line label="Responsable" value={form.owner_name} />
        <Line label="E-mail" value={form.owner_email} />
        <Line label="Localisation" value={[form.city, form.country].filter(Boolean).join(", ")} />
        <Line label="Devise / fuseau" value={`${form.currency} · ${form.timezone}`} />
      </Block>

      <Block title="Modules sélectionnés" onEdit={() => onEdit(3)}>
        {featureLabels.length === 0 ? (
          <p className="text-[12px] text-[var(--sa-muted)]">Aucun module sélectionné.</p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {featureLabels.map((label) => (
              <span key={label} className="inline-flex items-center gap-1 rounded-full bg-[var(--sa-surface-2)] px-2.5 py-1 text-[11px]">
                <Check className="h-3 w-3 text-[var(--sa-success)]" /> {label}
              </span>
            ))}
          </div>
        )}
      </Block>

      <Block title="Assistants IA" onEdit={() => onEdit(4)}>
        <Line label="Mentor IA" value={form.ai_assistant_name} />
        <Line label="Assistant de direction" value={form.ai_direction_name} />
        <Line label="Ton" value={form.ai_tone} />
        <Line label="Quota IA mensuel" value={`${form.ai_monthly_quota ?? 0} requêtes`} />
        <Line label="Agents sélectionnés" value={agentNames.join(", ") || "Aucun"} />
      </Block>

      <Block title="Abonnement et quotas" onEdit={() => onEdit(5)}>
        <Line label="Formule" value={plan ? plan.name : "—"} />
        <Line label="Facturation" value={form.billing_cycle} />
        <Line label="Montant" value={fcfa(net)} />
        <Line label="Essai" value={`${form.trial_days ?? 0} jour(s)`} />
        <Line label="Étudiants / collaborateurs" value={`${form.max_students ?? 0} / ${form.max_collaborators ?? 0}`} />
        <Line label="Stockage" value={`${form.storage_quota ?? 0} Go`} />
      </Block>

      <Block title="Domaine et accès" onEdit={() => onEdit(6)}>
        <Line label="Adresse prévue" value={`/a/${form.slug || "mon-academie"}`} />
        <Line label="Domaine personnalisé" value={form.custom_domain || "Non défini"} />
        <Line label="Responsable rattaché" value={form.owner_email} />
        <Line label="Invitation" value="Brouillon (aucun envoi automatique)" />
      </Block>
    </div>
  );
}
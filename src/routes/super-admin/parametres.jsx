import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { SaCard, SaSectionTitle, SaSwitch } from "@/components/superadmin/SaCard";
import { TInput, TArea, Field, SaveBar, ImageUploadField } from "@/components/superadmin/fields";
import { getSettingsAdmin, updateSettingsAdmin } from "@/lib/superAdmin";

export const Route = createFileRoute("/super-admin/parametres")({
  loader: async () => getSettingsAdmin(),
  head: () => ({ meta: [{ title: "Paramètres généraux — MentorIA" }] }),
  component: SettingsPage,
});

function SettingsPage() {
  const { settings } = Route.useLoaderData();
  const saveFn = useServerFn(updateSettingsAdmin);
  const [form, setForm] = useState({
    company_name: settings.company_name ?? "MentorIA",
    logo_url: settings.logo_url ?? "",
    contact_email: settings.contact_email ?? "",
    contact_phone: settings.contact_phone ?? "",
    address: settings.address ?? "",
    currency: settings.currency ?? "FCFA",
    language: settings.language ?? "fr",
    timezone: settings.timezone ?? "Africa/Ouagadougou",
    billing_email: settings.billing_email ?? "",
    billing_notes: settings.billing_notes ?? "",
    default_trial_days: settings.default_trial_days ?? 14,
    default_ai_quota: settings.default_ai_quota ?? 500,
    default_storage_quota: settings.default_storage_quota ?? 5,
    alert_thresholds: (settings.alert_thresholds ?? [70, 90, 100]).join(", "),
    ai_request_cost_fcfa: settings.ai_request_cost_fcfa ?? 0,
    ai_cost_source: settings.ai_cost_source ?? "",
    notify_email: settings.notify_email ?? false,
    notify_quota: settings.notify_quota ?? true,
    notify_tickets: settings.notify_tickets ?? true,
  });
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const set = (key) => (value) => {
    setForm((f) => ({ ...f, [key]: value }));
    setDirty(true);
  };

  const save = async () => {
    setSaving(true);
    try {
      await saveFn({
        data: {
          patch: {
            ...form,
            default_trial_days: Number(form.default_trial_days) || 0,
            default_ai_quota: Number(form.default_ai_quota) || 0,
            default_storage_quota: Number(form.default_storage_quota) || 0,
            ai_request_cost_fcfa: Number(form.ai_request_cost_fcfa) || 0,
            alert_thresholds: String(form.alert_thresholds)
              .split(",")
              .map((v) => Number(v.trim()))
              .filter((v) => Number.isFinite(v) && v > 0 && v <= 100),
          },
        },
      });
      setDirty(false);
      toast.success("Paramètres enregistrés");
    } catch (e) {
      toast.error(e?.message ?? "Enregistrement impossible");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-heading text-[24px] font-semibold tracking-tight">Paramètres généraux</h1>
        <p className="mt-1 text-[13px] text-[var(--sa-muted)]">
          Identité de l'entreprise propriétaire, valeurs par défaut et préférences. Le nom de l'entreprise est stocké en
          base : il peut être modifié sans toucher au code source.
        </p>
      </div>

      <SaCard>
        <SaSectionTitle title="Entreprise" subtitle="Nom, logo et coordonnées" />
        <div className="grid gap-4 sm:grid-cols-2">
          <TInput label="Nom de l'entreprise" value={form.company_name} onChange={set("company_name")} />
          <ImageUploadField label="Logo" value={form.logo_url} onChange={set("logo_url")} />
          <TInput label="E-mail de contact" value={form.contact_email} onChange={set("contact_email")} />
          <TInput label="Téléphone" value={form.contact_phone} onChange={set("contact_phone")} />
          <TInput label="Devise principale" value={form.currency} onChange={set("currency")} />
          <TInput label="Langue" value={form.language} onChange={set("language")} />
          <TInput label="Fuseau horaire" value={form.timezone} onChange={set("timezone")} />
          <div className="sm:col-span-2">
            <TArea label="Adresse" value={form.address} onChange={set("address")} rows={2} />
          </div>
        </div>
      </SaCard>

      <SaCard>
        <SaSectionTitle title="Facturation et valeurs par défaut" subtitle="Paramètres appliqués aux nouvelles académies" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <TInput label="E-mail de facturation" value={form.billing_email} onChange={set("billing_email")} />
          <TInput label="Essai par défaut (jours)" type="number" value={form.default_trial_days} onChange={set("default_trial_days")} />
          <TInput label="Quota IA par défaut (requêtes)" type="number" value={form.default_ai_quota} onChange={set("default_ai_quota")} />
          <TInput label="Stockage par défaut (Go)" type="number" value={form.default_storage_quota} onChange={set("default_storage_quota")} />
          <TInput label="Seuils d'alerte IA (%)" value={form.alert_thresholds} onChange={set("alert_thresholds")} hint="Séparés par des virgules — ex. : 70, 90, 100" />
          <TInput label="Coût estimé par requête IA (FCFA)" type="number" value={form.ai_request_cost_fcfa} onChange={set("ai_request_cost_fcfa")} hint="0 = coût non renseigné" />
          <TInput label="Source de la tarification IA" value={form.ai_cost_source} onChange={set("ai_cost_source")} hint="Ex. : grille interne, facture fournisseur" />
          <div className="sm:col-span-2">
            <TArea label="Notes de facturation" value={form.billing_notes} onChange={set("billing_notes")} rows={2} />
          </div>
        </div>
      </SaCard>

      <SaCard>
        <SaSectionTitle title="Préférences de notifications" subtitle="Aucune notification externe n'est envoyée pour le moment" />
        <div className="space-y-3">
          {[
            { key: "notify_email", label: "Notifications par e-mail" },
            { key: "notify_quota", label: "Alertes de dépassement de quota IA" },
            { key: "notify_tickets", label: "Alertes de nouveaux tickets d'assistance" },
          ].map((n) => (
            <div key={n.key} className="flex items-center justify-between gap-3 rounded-xl border border-[var(--sa-border)] px-3.5 py-2.5">
              <p className="text-[12.5px]">{n.label}</p>
              <SaSwitch checked={!!form[n.key]} onChange={set(n.key)} />
            </div>
          ))}
        </div>
      </SaCard>

      <SaveBar dirty={dirty} saving={saving} onSave={save} label="Enregistrer les paramètres" />
    </div>
  );
}
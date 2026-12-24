import { useState } from "react";
import { SaCard, SaSectionTitle } from "@/components/superadmin/SaCard";
import { TInput, TArea, SaveBar } from "@/components/superadmin/fields";

// Configuration générale d'une académie cliente (identité + contacts).
export default function AcademyIdentityForm({ academy, onSave, saving }) {
  const [form, setForm] = useState({
    name: academy.name ?? "",
    owner_name: academy.owner_name ?? "",
    owner_email: academy.owner_email ?? "",
    contact_email: academy.contact_email ?? "",
    contact_phone: academy.contact_phone ?? "",
    country: academy.country ?? "",
    city: academy.city ?? "",
    sector: academy.sector ?? "",
    tagline: academy.tagline ?? "",
    description: academy.description ?? "",
    currency: academy.currency ?? "FCFA",
    timezone: academy.timezone ?? "Africa/Ouagadougou",
    default_language: academy.default_language ?? "fr",
  });
  const [dirty, setDirty] = useState(false);
  const set = (key) => (value) => {
    setForm((f) => ({ ...f, [key]: value }));
    setDirty(true);
  };

  return (
    <SaCard>
      <SaSectionTitle title="Informations générales" subtitle="Identité et coordonnées de l'académie cliente" />
      <div className="grid gap-4 sm:grid-cols-2">
        <TInput label="Nom de l'académie" value={form.name} onChange={set("name")} />
        <TInput label="Domaine d'activité" value={form.sector} onChange={set("sector")} />
        <TInput label="Nom du responsable" value={form.owner_name} onChange={set("owner_name")} />
        <TInput label="E-mail du responsable" value={form.owner_email} onChange={set("owner_email")} type="email" />
        <TInput label="E-mail de contact" value={form.contact_email} onChange={set("contact_email")} type="email" />
        <TInput label="Téléphone" value={form.contact_phone} onChange={set("contact_phone")} />
        <TInput label="Pays" value={form.country} onChange={set("country")} />
        <TInput label="Ville" value={form.city} onChange={set("city")} />
        <TInput label="Devise" value={form.currency} onChange={set("currency")} />
        <TInput label="Fuseau horaire" value={form.timezone} onChange={set("timezone")} />
        <TInput label="Langue principale" value={form.default_language} onChange={set("default_language")} />
        <TInput label="Slogan" value={form.tagline} onChange={set("tagline")} />
      </div>
      <div className="mt-4">
        <TArea label="Description" value={form.description} onChange={set("description")} rows={3} />
      </div>
      <SaveBar dirty={dirty} saving={saving} onSave={() => onSave(form, () => setDirty(false))} />
    </SaCard>
  );
}
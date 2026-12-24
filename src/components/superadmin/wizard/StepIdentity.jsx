import { TInput, TArea, TSelect } from "@/components/superadmin/fields";

const CURRENCIES = [
  { value: "FCFA", label: "FCFA (XOF)" },
  { value: "XAF", label: "FCFA (XAF)" },
  { value: "EUR", label: "Euro (EUR)" },
  { value: "USD", label: "Dollar (USD)" },
];
const LANGUAGES = [
  { value: "fr", label: "Français" },
  { value: "en", label: "Anglais" },
];
const TIMEZONES = [
  { value: "Africa/Ouagadougou", label: "Africa/Ouagadougou (UTC+0)" },
  { value: "Africa/Abidjan", label: "Africa/Abidjan (UTC+0)" },
  { value: "Africa/Dakar", label: "Africa/Dakar (UTC+0)" },
  { value: "Africa/Douala", label: "Africa/Douala (UTC+1)" },
  { value: "Europe/Paris", label: "Europe/Paris (UTC+1)" },
];

export default function StepIdentity({ form, set }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <TInput label="Nom de l'académie *" value={form.name} onChange={set("name")} placeholder="Ex. : Leadership Excellence" />
      <TInput label="Domaine d'activité" value={form.sector} onChange={set("sector")} placeholder="Ex. : Coaching & leadership" />
      <TInput label="Nom du responsable" value={form.owner_name} onChange={set("owner_name")} />
      <TInput label="E-mail professionnel du responsable" type="email" value={form.owner_email} onChange={set("owner_email")} />
      <TInput label="Téléphone" value={form.contact_phone} onChange={set("contact_phone")} />
      <TInput label="Pays" value={form.country} onChange={set("country")} />
      <TInput label="Ville" value={form.city} onChange={set("city")} />
      <TSelect label="Devise" value={form.currency} onChange={set("currency")} options={CURRENCIES} />
      <TSelect label="Fuseau horaire" value={form.timezone} onChange={set("timezone")} options={TIMEZONES} />
      <TSelect label="Langue principale" value={form.default_language} onChange={set("default_language")} options={LANGUAGES} />
      <div className="sm:col-span-2">
        <TArea label="Description" value={form.description} onChange={set("description")} rows={3} placeholder="Présentez l'académie en quelques lignes." />
      </div>
    </div>
  );
}
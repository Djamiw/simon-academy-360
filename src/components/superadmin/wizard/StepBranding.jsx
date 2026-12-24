import { TInput, TArea, TSelect, ColorField, ImageUploadField, Field } from "@/components/superadmin/fields";

const FONTS = [
  { value: "Playfair Display", label: "Playfair Display (serif élégant)" },
  { value: "Manrope", label: "Manrope (moderne)" },
  { value: "Inter", label: "Inter (neutre)" },
  { value: "Georgia", label: "Georgia (classique)" },
];

export default function StepBranding({ form, set }) {
  const setSocial = (key) => (value) => set("social_links")({ ...(form.social_links ?? {}), [key]: value });
  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <ImageUploadField label="Logo" value={form.logo_url} onChange={set("logo_url")} hint="Format carré recommandé" />
        <ImageUploadField label="Photographie du coach" value={form.coach_photo_url} onChange={set("coach_photo_url")} />
        <ImageUploadField label="Image de couverture" value={form.cover_image_url} onChange={set("cover_image_url")} />
        <TInput label="Nom du coach" value={form.coach_name} onChange={set("coach_name")} />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <TInput label="Slogan" value={form.tagline} onChange={set("tagline")} placeholder="La phrase d'accroche de l'académie" />
        <TSelect label="Typographie des titres" value={form.heading_font} onChange={set("heading_font")} options={FONTS} />
        <TSelect label="Typographie du texte" value={form.body_font} onChange={set("body_font")} options={FONTS} />
      </div>

      <div>
        <TArea label="Biographie du coach" value={form.coach_biography} onChange={set("coach_biography")} rows={3} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <ColorField label="Couleur principale" value={form.primary_color} onChange={set("primary_color")} />
        <ColorField label="Couleur secondaire" value={form.secondary_color} onChange={set("secondary_color")} />
        <ColorField label="Couleur d'accent" value={form.accent_color} onChange={set("accent_color")} />
        <ColorField label="Fond" value={form.background_color} onChange={set("background_color")} />
        <ColorField label="Texte" value={form.text_color} onChange={set("text_color")} />
      </div>

      <div>
        <p className="sa-label">Réseaux sociaux</p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Facebook"><input className="sa-input" value={form.social_links?.facebook ?? ""} onChange={(e) => setSocial("facebook")(e.target.value)} /></Field>
          <Field label="Instagram"><input className="sa-input" value={form.social_links?.instagram ?? ""} onChange={(e) => setSocial("instagram")(e.target.value)} /></Field>
          <Field label="LinkedIn"><input className="sa-input" value={form.social_links?.linkedin ?? ""} onChange={(e) => setSocial("linkedin")(e.target.value)} /></Field>
          <Field label="YouTube"><input className="sa-input" value={form.social_links?.youtube ?? ""} onChange={(e) => setSocial("youtube")(e.target.value)} /></Field>
        </div>
      </div>
    </div>
  );
}
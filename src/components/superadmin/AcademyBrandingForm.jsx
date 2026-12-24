import { useState } from "react";
import { SaCard, SaSectionTitle } from "@/components/superadmin/SaCard";
import { TInput, TArea, TSelect, ColorField, ImageUploadField, SaveBar, Field } from "@/components/superadmin/fields";

const FONTS = [
  { value: "Playfair Display", label: "Playfair Display (serif élégant)" },
  { value: "Manrope", label: "Manrope (moderne)" },
  { value: "Inter", label: "Inter (neutre)" },
  { value: "Georgia", label: "Georgia (classique)" },
];

// Personnalisation visuelle : couleurs, typographies, logo, photos, réseaux sociaux.
export default function AcademyBrandingForm({ academy, onSave, saving }) {
  const [form, setForm] = useState({
    primary_color: academy.primary_color ?? "#F1C67F",
    secondary_color: academy.secondary_color ?? "#122A24",
    accent_color: academy.accent_color ?? "#F1C67F",
    background_color: academy.background_color ?? "#091612",
    text_color: academy.text_color ?? "#FAF6EB",
    heading_font: academy.heading_font ?? "Playfair Display",
    body_font: academy.body_font ?? "Manrope",
    logo_url: academy.logo_url ?? "",
    cover_image_url: academy.cover_image_url ?? "",
    coach_name: academy.coach_name ?? "",
    coach_photo_url: academy.coach_photo_url ?? "",
    coach_biography: academy.coach_biography ?? "",
    social_links: {
      facebook: academy.social_links?.facebook ?? "",
      instagram: academy.social_links?.instagram ?? "",
      linkedin: academy.social_links?.linkedin ?? "",
      youtube: academy.social_links?.youtube ?? "",
    },
  });
  const [dirty, setDirty] = useState(false);
  const set = (key) => (value) => {
    setForm((f) => ({ ...f, [key]: value }));
    setDirty(true);
  };
  const setSocial = (key) => (value) => {
    setForm((f) => ({ ...f, social_links: { ...f.social_links, [key]: value } }));
    setDirty(true);
  };

  return (
    <SaCard>
      <SaSectionTitle title="Personnalisation de la marque" subtitle="Couleurs, typographies et visuels de l'académie" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <ColorField label="Couleur principale" value={form.primary_color} onChange={set("primary_color")} />
        <ColorField label="Couleur secondaire" value={form.secondary_color} onChange={set("secondary_color")} />
        <ColorField label="Couleur d'accent" value={form.accent_color} onChange={set("accent_color")} />
        <ColorField label="Fond" value={form.background_color} onChange={set("background_color")} />
        <ColorField label="Texte" value={form.text_color} onChange={set("text_color")} />
        <div className="grid grid-cols-1 gap-3">
          <TSelect label="Typographie des titres" value={form.heading_font} onChange={set("heading_font")} options={FONTS} />
          <TSelect label="Typographie du texte" value={form.body_font} onChange={set("body_font")} options={FONTS} />
        </div>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <ImageUploadField label="Logo" value={form.logo_url} onChange={set("logo_url")} />
        <ImageUploadField label="Image de couverture" value={form.cover_image_url} onChange={set("cover_image_url")} />
        <ImageUploadField label="Photographie du coach" value={form.coach_photo_url} onChange={set("coach_photo_url")} />
        <TInput label="Nom du coach" value={form.coach_name} onChange={set("coach_name")} />
      </div>

      <div className="mt-4">
        <TArea label="Biographie du coach" value={form.coach_biography} onChange={set("coach_biography")} rows={3} />
      </div>

      <div className="mt-5">
        <p className="sa-label">Réseaux sociaux</p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Facebook"><input className="sa-input" value={form.social_links.facebook} onChange={(e) => setSocial("facebook")(e.target.value)} /></Field>
          <Field label="Instagram"><input className="sa-input" value={form.social_links.instagram} onChange={(e) => setSocial("instagram")(e.target.value)} /></Field>
          <Field label="LinkedIn"><input className="sa-input" value={form.social_links.linkedin} onChange={(e) => setSocial("linkedin")(e.target.value)} /></Field>
          <Field label="YouTube"><input className="sa-input" value={form.social_links.youtube} onChange={(e) => setSocial("youtube")(e.target.value)} /></Field>
        </div>
      </div>

      <SaveBar dirty={dirty} saving={saving} onSave={() => onSave(form, () => setDirty(false))} />
    </SaCard>
  );
}
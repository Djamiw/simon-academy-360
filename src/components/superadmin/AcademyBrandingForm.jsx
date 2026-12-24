import { useState } from "react";
import { SaCard, SaSectionTitle } from "@/components/superadmin/SaCard";
import { TInput, TArea, TSelect, ColorField, SaveBar, Field } from "@/components/superadmin/fields";
import PhotoStudioField from "@/components/superadmin/PhotoStudioField";
import { FONT_FAMILIES, FONT_PAIRS, TEMPLATES, normalizeMedia, normalizeHero } from "@/lib/academyTheme";

const pairOptions = FONT_PAIRS.map((p) => ({ value: p.id, label: p.label }));
const fontOptions = FONT_FAMILIES.map((f) => ({ value: f, label: f }));

// Personnalisation visuelle : modèle graphique, couleurs, typographies,
// photographies (cadrage, point focal, dégradé) et textes de la section
// principale. Les réglages alimentent directement le moteur de thème Prestige.
export default function AcademyBrandingForm({ academy, onSave, saving }) {
  const media = normalizeMedia(academy);
  const hero = normalizeHero(academy);
  const typo = academy.typography_settings ?? {};

  const [form, setForm] = useState({
    template_id: academy.template_id || "prestige",
    primary_color: academy.primary_color ?? "#F1C67F",
    secondary_color: academy.secondary_color ?? "#122A24",
    accent_color: academy.accent_color ?? "#F1C67F",
    background_color: academy.background_color ?? "#091612",
    text_color: academy.text_color ?? "#FAF6EB",
    typography_settings: {
      pair: typo.pair || "playfair-manrope",
      heading: typo.heading || academy.heading_font || "Playfair Display",
      body: typo.body || academy.body_font || "Manrope",
    },
    hero_settings: { ...hero },
    media_settings: {
      cover: { ...media.cover },
      coach: { ...media.coach },
      logo: { ...media.logo },
      secondary: { ...media.secondary },
    },
    social_links: {
      facebook: academy.social_links?.facebook ?? "",
      instagram: academy.social_links?.instagram ?? "",
      linkedin: academy.social_links?.linkedin ?? "",
      youtube: academy.social_links?.youtube ?? "",
    },
  });
  const [dirty, setDirty] = useState(false);
  const touch = () => setDirty(true);
  const set = (key) => (value) => {
    setForm((f) => ({ ...f, [key]: value }));
    touch();
  };
  const setHero = (key) => (value) => {
    setForm((f) => ({ ...f, hero_settings: { ...f.hero_settings, [key]: value } }));
    touch();
  };
  const setMedia = (key) => (value) => {
    setForm((f) => ({ ...f, media_settings: { ...f.media_settings, [key]: value } }));
    touch();
  };
  const setPair = (id) => {
    const pair = FONT_PAIRS.find((p) => p.id === id);
    if (!pair) return;
    setForm((f) => ({
      ...f,
      typography_settings: { pair: id, heading: pair.heading, body: pair.body },
    }));
    touch();
  };
  const setTypo = (key) => (value) => {
    setForm((f) => ({ ...f, typography_settings: { ...f.typography_settings, [key]: value } }));
    touch();
  };
  const setSocial = (key) => (value) => {
    setForm((f) => ({ ...f, social_links: { ...f.social_links, [key]: value } }));
    touch();
  };

  const submit = () => {
    const m = form.media_settings;
    const patch = {
      ...form,
      heading_font: form.typography_settings.heading,
      body_font: form.typography_settings.body,
      logo_url: m.logo.url || "",
      cover_image_url: m.cover.url || "",
      coach_photo_url: m.coach.url || "",
      secondary_photo_url: m.secondary.url || "",
    };
    onSave(patch, () => setDirty(false));
  };

  return (
    <SaCard>
      <SaSectionTitle
        title="Personnalisation de la marque"
        subtitle="Modèle graphique, couleurs, typographies et photographies de la vitrine"
      />

      <div className="mb-5">
        <p className="sa-label">Modèle graphique</p>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
          {TEMPLATES.map((t) => {
            const active = form.template_id === t.id;
            return (
              <button
                key={t.id}
                type="button"
                disabled={!t.available}
                onClick={() => {
                  set("template_id")(t.id);
                }}
                className={`rounded-xl border p-3 text-left transition-colors ${
                  active
                    ? "border-[var(--sa-primary)] bg-[var(--sa-primary)]/10"
                    : "border-[var(--sa-border)]"
                } ${t.available ? "cursor-pointer" : "cursor-not-allowed opacity-45"}`}
              >
                <p className="text-[12.5px] font-semibold">{t.label}</p>
                <p className="mt-0.5 text-[10.5px] text-[var(--sa-muted)]">
                  {t.available ? t.description : "Bientôt disponible"}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <ColorField label="Couleur principale (accent)" value={form.primary_color} onChange={set("primary_color")} />
        <ColorField label="Couleur secondaire (surfaces)" value={form.secondary_color} onChange={set("secondary_color")} />
        <ColorField label="Couleur d'accent" value={form.accent_color} onChange={set("accent_color")} />
        <ColorField label="Fond" value={form.background_color} onChange={set("background_color")} />
        <ColorField label="Texte" value={form.text_color} onChange={set("text_color")} />
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        <TSelect
          label="Association typographique"
          value={form.typography_settings.pair}
          onChange={setPair}
          options={pairOptions}
        />
        <TSelect
          label="Police des grands titres"
          value={form.typography_settings.heading}
          onChange={setTypo("heading")}
          options={fontOptions}
        />
        <TSelect
          label="Police des paragraphes"
          value={form.typography_settings.body}
          onChange={setTypo("body")}
          options={fontOptions}
        />
      </div>

      <div className="mt-6">
        <p className="sa-label">Textes de la section principale</p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <TInput label="Accroche (petit texte)" value={form.hero_settings.eyebrow} onChange={setHero("eyebrow")} placeholder="Académie de transformation · Ville" />
          <TInput label="Titre principal" value={form.hero_settings.title} onChange={setHero("title")} placeholder="De l'inspiration" />
          <TInput label="Mot en évidence (italique accentué)" value={form.hero_settings.accent} onChange={setHero("accent")} placeholder="à l'action." />
        </div>
        <div className="mt-4">
          <TArea label="Sous-titre" value={form.hero_settings.subtitle} onChange={setHero("subtitle")} rows={2} />
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <TInput label="Bouton principal" value={form.hero_settings.primary_label} onChange={setHero("primary_label")} placeholder="Découvrir les formations" />
          <TInput label="Bouton secondaire" value={form.hero_settings.secondary_label} onChange={setHero("secondary_label")} placeholder="Découvrir les conférences" />
          <TInput label="Vidéo de présentation (URL)" value={form.hero_settings.video_url} onChange={setHero("video_url")} placeholder="https://…mp4" />
        </div>
      </div>

      <div className="mt-6">
        <p className="sa-label">Photographies</p>
        <div className="grid gap-4 lg:grid-cols-2">
          <PhotoStudioField
            label="Photographie de couverture"
            hint="Grande image de la section principale (ordinateur : texte à gauche, image à droite)"
            value={form.media_settings.cover}
            onChange={setMedia("cover")}
            allowGradient
            aspect="aspect-[16/9]"
          />
          <PhotoStudioField
            label="Photographie du coach / responsable"
            hint="Portrait affiché dans la section « coach »"
            value={form.media_settings.coach}
            onChange={setMedia("coach")}
            aspect="aspect-[4/5]"
          />
          <PhotoStudioField
            label="Logo"
            hint="Affiché dans la barre de navigation"
            value={form.media_settings.logo}
            onChange={setMedia("logo")}
            aspect="aspect-square max-w-[140px]"
          />
          <PhotoStudioField
            label="Photographie secondaire"
            hint="Visuel d'appoint (événements, bibliothèque)"
            value={form.media_settings.secondary}
            onChange={setMedia("secondary")}
            aspect="aspect-[4/3]"
          />
        </div>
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

      <SaveBar dirty={dirty} saving={saving} onSave={submit} />
    </SaCard>
  );
}
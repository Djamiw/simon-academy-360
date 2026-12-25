import { TInput, TArea, TSelect, LinesField, Toggle, Field } from "@/components/studio/Fields";
import UploadField from "@/components/studio/UploadField";
import { Image } from "@/components/ui/image";
import { cn } from "@/lib/utils";

export const FORMATS = [
  { value: "en_ligne", label: "Entièrement en ligne", desc: "Vidéos, textes et ressources accessibles à distance." },
  { value: "presentiel", label: "En présentiel", desc: "Sessions en salle à des dates définies." },
  { value: "hybride", label: "Hybride", desc: "En ligne + rendez-vous présentiels." },
  { value: "direct", label: "En direct", desc: "Sessions live animées à des dates fixes." },
  { value: "autonome", label: "Autonome", desc: "À votre rythme, sans date ni session." },
];

export function IdentityStep({ form, set }) {
  return (
    <div className="space-y-4">
      <TInput label="Titre de la formation" value={form.title} onChange={(v) => set("title", v)} placeholder="Ex. Développer son leadership" />
      <TInput label="Sous-titre" value={form.subtitle} onChange={(v) => set("subtitle", v)} placeholder="Une promesse courte et claire" />
      <TArea label="Description courte" value={form.description} onChange={(v) => set("description", v)} rows={2} hint="Affichée sur les cartes du catalogue." />
      <TArea label="Description complète" value={form.long_description} onChange={(v) => set("long_description", v)} rows={5} />

      <Field label="Image de couverture">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative h-28 w-full overflow-hidden rounded-xl border border-white/10 bg-forest-950 sm:w-48">
            {form.cover_url ? (
              <Image src={form.cover_url} alt="" className="h-full w-full" />
            ) : (
              <span className="flex h-full items-center justify-center text-[11px] text-mist/35">Aucune image</span>
            )}
          </div>
          <div className="flex-1 space-y-2">
            <TInput value={form.cover_url} onChange={(v) => set("cover_url", v)} placeholder="https://…" />
            <UploadField
              kind="public"
              accept="image/*"
              label="Téléverser une couverture"
              value={form.cover_url}
              onChange={(v) => set("cover_url", v)}
            />
          </div>
        </div>
      </Field>

      <TInput
        label="Vidéo de présentation (optionnelle)"
        value={form.video_url}
        onChange={(v) => set("video_url", v)}
        placeholder="https://www.youtube.com/watch?v=… ou https://…/video.mp4"
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <TInput label="Catégorie" value={form.category} onChange={(v) => set("category", v)} placeholder="Leadership, Finance, Bien-être…" />
        <TSelect
          label="Niveau"
          value={form.level}
          onChange={(v) => set("level", v)}
          options={[
            { value: "", label: "— Choisir —" },
            { value: "Débutant", label: "Débutant" },
            { value: "Intermédiaire", label: "Intermédiaire" },
            { value: "Avancé", label: "Avancé" },
            { value: "Tous niveaux", label: "Tous niveaux" },
          ]}
        />
        <TSelect
          label="Langue"
          value={form.language}
          onChange={(v) => set("language", v)}
          options={[
            { value: "Français", label: "Français" },
            { value: "Anglais", label: "Anglais" },
            { value: "Autre", label: "Autre" },
          ]}
        />
        <TInput label="Formateur responsable" value={form.trainer} onChange={(v) => set("trainer", v)} />
      </div>
      <TInput label="Public cible" value={form.audience} onChange={(v) => set("audience", v)} placeholder="Ex. managers, entrepreneurs, étudiants…" />
    </div>
  );
}

export function ObjectivesStep({ form, set }) {
  return (
    <div className="space-y-4">
      <LinesField label="Compétences à acquérir" value={form.skills} onChange={(v) => set("skills", v)} rows={3} />
      <LinesField label="Objectifs d'apprentissage" value={form.objectives} onChange={(v) => set("objectives", v)} rows={3} />
      <LinesField label="Prérequis" value={form.prerequisites} onChange={(v) => set("prerequisites", v)} rows={2} placeholder="Aucun prérequis si vide" />
      <LinesField label="Résultats attendus" value={form.outcomes} onChange={(v) => set("outcomes", v)} rows={3} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TInput label="Durée estimée" value={form.estimated_duration} onChange={(v) => set("estimated_duration", v)} placeholder="Ex. 6 semaines · 12 h" />
        <TSelect
          label="Rythme recommandé"
          value={form.pace}
          onChange={(v) => set("pace", v)}
          options={[
            { value: "", label: "— Choisir —" },
            { value: "À votre rythme", label: "À votre rythme" },
            { value: "1 leçon par semaine", label: "1 leçon par semaine" },
            { value: "2 leçons par semaine", label: "2 leçons par semaine" },
            { value: "Intensif", label: "Intensif" },
          ]}
        />
      </div>
      <TArea label="Matériel nécessaire" value={form.materials} onChange={(v) => set("materials", v)} rows={2} placeholder="Ex. cahier, ordinateur, connexion internet…" />
    </div>
  );
}

export function ModalitiesStep({ form, set }) {
  const f = form.format || "en_ligne";
  const inPerson = f === "presentiel" || f === "hybride";
  const dated = inPerson || f === "direct";
  return (
    <div className="space-y-4">
      <Field label="Modalité de la formation">
        <div className="grid gap-2 sm:grid-cols-2">
          {FORMATS.map((o) => (
            <button
              key={o.value}
              type="button"
              onClick={() => set("format", o.value)}
              className={cn(
                "rounded-xl border px-4 py-3 text-left transition-colors",
                f === o.value ? "border-gold/60 bg-gold/10" : "border-white/10 bg-forest-900/60 hover:border-white/25"
              )}
            >
              <span className={cn("block text-[13px] font-semibold", f === o.value ? "text-gold" : "text-ivory")}>{o.label}</span>
              <span className="mt-0.5 block text-[11px] leading-relaxed text-mist/45">{o.desc}</span>
            </button>
          ))}
        </div>
      </Field>

      {dated && (
        <div className="grid gap-4 sm:grid-cols-2">
          <TInput label="Date de début" type="date" value={form.start_date ? String(form.start_date).slice(0, 10) : ""} onChange={(v) => set("start_date", v)} />
          <TInput label="Date de fin" type="date" value={form.end_date ? String(form.end_date).slice(0, 10) : ""} onChange={(v) => set("end_date", v)} />
          <TInput label="Horaires" value={form.schedule} onChange={(v) => set("schedule", v)} placeholder="Ex. samedis 9h–12h" />
          <TInput label="Capacité maximale" type="number" min={0} value={form.capacity ?? 0} onChange={(v) => set("capacity", Number(v) || 0)} />
        </div>
      )}

      {inPerson && (
        <TInput label="Lieu" value={form.location} onChange={(v) => set("location", v)} placeholder="Ex. Ouagadougou, Centre de conférences…" />
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Toggle
          label="Accès illimité dans le temps"
          checked={form.unlimited_access !== false}
          onChange={(v) => set("unlimited_access", v)}
          hint="Désactivez pour limiter l'accès à un nombre de jours."
        />
        {form.unlimited_access === false && (
          <TInput label="Durée d'accès (jours)" type="number" min={1} value={form.access_days ?? 0} onChange={(v) => set("access_days", Number(v) || 0)} />
        )}
      </div>

      <TSelect
        label="Progression"
        value={form.progression_mode || "libre"}
        onChange={(v) => set("progression_mode", v)}
        options={[
          { value: "libre", label: "Libre — les leçons dans l'ordre souhaité" },
          { value: "sequentielle", label: "Séquentielle — chaque leçon débloque la suivante" },
        ]}
      />

      <div className="space-y-3 rounded-xl border border-white/10 bg-forest-950/40 p-4">
        <Toggle
          label="Délivrer un certificat à la fin de la formation"
          checked={form.certificate_enabled !== false}
          onChange={(v) => set("certificate_enabled", v)}
        />
        {form.certificate_enabled !== false && (
          <>
            <TInput
              label="Titre du certificat"
              value={form.certificate_title}
              onChange={(v) => set("certificate_title", v)}
              placeholder="Certificat de réussite"
            />
            <TInput
              label="Conditions d'obtention"
              value={form.certificate_conditions}
              onChange={(v) => set("certificate_conditions", v)}
              placeholder="Toutes les leçons de la formation terminées"
            />
          </>
        )}
      </div>
    </div>
  );
}

export function PricingStep({ form, set, currency }) {
  const free = form.is_free !== false;
  return (
    <div className="space-y-4">
      <div className="grid gap-2 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => set("is_free", true)}
          className={cn(
            "rounded-xl border px-4 py-3 text-left transition-colors",
            free ? "border-gold/60 bg-gold/10" : "border-white/10 bg-forest-900/60"
          )}
        >
          <span className={cn("block text-[13px] font-semibold", free ? "text-gold" : "text-ivory")}>Formation gratuite</span>
          <span className="mt-0.5 block text-[11px] text-mist/45">Accessible à tous les étudiants inscrits.</span>
        </button>
        <button
          type="button"
          onClick={() => set("is_free", false)}
          className={cn(
            "rounded-xl border px-4 py-3 text-left transition-colors",
            !free ? "border-gold/60 bg-gold/10" : "border-white/10 bg-forest-900/60"
          )}
        >
          <span className={cn("block text-[13px] font-semibold", !free ? "text-gold" : "text-ivory")}>Formation payante</span>
          <span className="mt-0.5 block text-[11px] text-mist/45">Nécessite un droit d'accès valide.</span>
        </button>
      </div>

      {!free && (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <TInput label={`Prix (${currency})`} type="number" min={0} value={form.price_fcfa ?? 0} onChange={(v) => set("price_fcfa", Number(v) || 0)} />
            <TInput label="Devise" value={form.currency ?? currency} onChange={(v) => set("currency", v)} />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <TInput label={`Prix promotionnel (${currency})`} type="number" min={0} value={form.promo_price_fcfa ?? 0} onChange={(v) => set("promo_price_fcfa", Number(v) || 0)} />
            <TInput label="Début de la promotion" type="date" value={form.promo_start ? String(form.promo_start).slice(0, 10) : ""} onChange={(v) => set("promo_start", v)} />
            <TInput label="Fin de la promotion" type="date" value={form.promo_end ? String(form.promo_end).slice(0, 10) : ""} onChange={(v) => set("promo_end", v)} />
          </div>
          <Toggle
            label="Incluse dans un abonnement de l'académie"
            checked={Boolean(form.included_in_subscription)}
            onChange={(v) => set("included_in_subscription", v)}
            hint="Information affichée aux visiteurs. Aucun paiement n'est déclenché ici."
          />
        </>
      )}
    </div>
  );
}
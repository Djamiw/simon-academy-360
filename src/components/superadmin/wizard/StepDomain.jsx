import { Globe, Mail, ShieldCheck, Wand2 } from "lucide-react";
import { TInput, Field } from "@/components/superadmin/fields";

const toSlug = (value) =>
  String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);

export default function StepDomain({ form, set }) {
  const slug = form.slug || toSlug(form.name) || "mon-academie";
  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="sa-label">Adresse de l'académie (slug unique)</label>
          <div className="flex gap-2">
            <input value={form.slug ?? ""} onChange={(e) => set("slug")(toSlug(e.target.value))} className="sa-input" placeholder="mon-academie" />
            <button type="button" onClick={() => set("slug")(toSlug(form.name))} className="sa-btn sa-btn-ghost shrink-0 !px-3" title="Générer depuis le nom">
              <Wand2 className="h-4 w-4" />
            </button>
          </div>
          <p className="mt-1 text-[10.5px] text-[var(--sa-muted)]">L'unicité est vérifiée côté serveur lors de la création (suffixe automatique si déjà pris).</p>
        </div>
        <TInput label="Domaine personnalisé (préparé, non activé)" value={form.custom_domain} onChange={set("custom_domain")} placeholder="academie.mondomaine.com" />
      </div>

      <div className="rounded-xl border border-[var(--sa-border)] bg-[var(--sa-surface-2)] px-4 py-4">
        <p className="flex items-center gap-2 text-[11.5px] font-semibold uppercase tracking-wider text-[var(--sa-muted)]">
          <Globe className="h-3.5 w-3.5" /> Adresse prévue
        </p>
        <p className="mt-2 break-all font-mono text-[13px] text-[var(--sa-primary-soft)]">/a/{slug}</p>
        <p className="mt-1 text-[11px] text-[var(--sa-muted)]">
          L'académie restera privée (statut « en configuration » ou « essai ») jusqu'à une activation explicite. Le domaine personnalisé
          devra être configuré ultérieurement.
        </p>
      </div>

      <div className="rounded-xl border border-[var(--sa-border)] px-4 py-4">
        <p className="flex items-center gap-2 text-[11.5px] font-semibold uppercase tracking-wider text-[var(--sa-muted)]">
          <Mail className="h-3.5 w-3.5" /> Responsable autorisé
        </p>
        <Field label="E-mail du propriétaire rattaché">
          <input type="email" value={form.owner_email ?? ""} onChange={(e) => set("owner_email")(e.target.value)} className="sa-input" placeholder="responsable@academie.com" />
        </Field>
        <p className="mt-2 flex items-start gap-1.5 text-[11px] text-[var(--sa-muted)]">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          Une invitation sera préparée en brouillon (adhésion « invité », rôle ACADEMY_OWNER). Aucun e-mail ne sera envoyé
          automatiquement et aucun mot de passe temporaire n'est créé.
        </p>
      </div>
    </div>
  );
}
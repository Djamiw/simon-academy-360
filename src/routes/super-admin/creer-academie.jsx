import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  Save,
  Eye,
  CheckCircle2,
  Rocket,
  Loader2,
  AlertTriangle,
} from "lucide-react";
import { SaCard } from "@/components/superadmin/SaCard";
import AcademyPreview from "@/components/superadmin/AcademyPreview";
import StepIdentity from "@/components/superadmin/wizard/StepIdentity";
import StepBranding from "@/components/superadmin/wizard/StepBranding";
import StepModules from "@/components/superadmin/wizard/StepModules";
import StepAI from "@/components/superadmin/wizard/StepAI";
import StepPlan from "@/components/superadmin/wizard/StepPlan";
import StepDomain from "@/components/superadmin/wizard/StepDomain";
import StepReview from "@/components/superadmin/wizard/StepReview";
import { createAcademyFromDraft, getWizardCatalog, saveAcademyDraft } from "@/lib/superAdmin";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/super-admin/creer-academie")({
  loader: async () => getWizardCatalog(),
  head: () => ({ meta: [{ title: "Créer une académie — MentorIA" }] }),
  component: CreateAcademyPage,
});

const STEPS = [
  "Informations générales",
  "Personnalisation de la marque",
  "Fonctionnalités",
  "Assistants IA",
  "Abonnement et facturation",
  "Domaine et accès",
  "Récapitulatif",
];

const toSlug = (value) =>
  String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);

function CreateAcademyPage() {
  const catalog = Route.useLoaderData();
  const saveDraftFn = useServerFn(saveAcademyDraft);
  const createFn = useServerFn(createAcademyFromDraft);

  const [step, setStep] = useState(1);
  const [device, setDevice] = useState("desktop");
  const [savingDraft, setSavingDraft] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState(null);
  const [draftId, setDraftId] = useState("");

  const [form, setForm] = useState(() => ({
    name: "",
    owner_name: "",
    owner_email: "",
    contact_phone: "",
    country: "",
    city: "",
    sector: "",
    description: "",
    currency: catalog.defaults.currency,
    timezone: catalog.defaults.timezone,
    default_language: catalog.defaults.language,
    tagline: "",
    logo_url: "",
    coach_name: "",
    coach_photo_url: "",
    cover_image_url: "",
    primary_color: "#7C3AED",
    secondary_color: "#111827",
    accent_color: "#A78BFA",
    background_color: "#0B1020",
    text_color: "#FFFFFF",
    heading_font: "Manrope",
    body_font: "Manrope",
    social_links: {},
    coach_biography: "",
    enabled_features: ["vitrine", "formations", "bibliotheque"],
    ai_assistant_name: "",
    ai_direction_name: "",
    ai_assistant_avatar: "",
    ai_tone: "professionnel",
    ai_style: "",
    ai_language: "fr",
    ai_expertise: [],
    ai_instructions: "",
    ai_limits: "",
    enabled_agents: [],
    subscription_plan: catalog.plans.find((p) => p.code === "essentiel")?.code ?? catalog.plans[0]?.code ?? "",
    billing_cycle: "mensuel",
    trial_days: catalog.defaults.trial_days,
    setup_fee_fcfa: 0,
    discount_percent: 0,
    max_students: catalog.plans.find((p) => p.code === "essentiel")?.max_students ?? 100,
    max_collaborators: catalog.plans.find((p) => p.code === "essentiel")?.max_collaborators ?? 2,
    ai_monthly_quota: catalog.defaults.ai_quota,
    storage_quota: catalog.defaults.storage_quota,
    slug: "",
    custom_domain: "",
  }));

  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));

  const draftPayload = () => ({
    ...form,
    id: draftId || undefined,
    slug: form.slug || toSlug(form.name),
    setup_step: step,
  });

  const saveDraft = async () => {
    setSavingDraft(true);
    setError("");
    try {
      const res = await saveDraftFn({ data: { draft: draftPayload() } });
      if (res.locked) {
        setError("Cette académie a déjà été créée : elle ne peut plus être modifiée comme brouillon.");
      } else {
        setDraftId(res.id);
        if (!form.slug) setForm((f) => ({ ...f, slug: res.slug }));
        toast.success("Brouillon enregistré");
      }
    } catch (e) {
      setError(e?.message ?? "Enregistrement du brouillon impossible");
    } finally {
      setSavingDraft(false);
    }
  };

  const next = () => {
    setError("");
    if (step === 1 && String(form.name).trim().length < 2) {
      setError("Le nom de l'académie est obligatoire pour continuer.");
      return;
    }
    if (step === 5 && !form.subscription_plan) {
      setError("Choisissez une formule d'abonnement.");
      return;
    }
    setStep((s) => Math.min(7, s + 1));
  };

  const create = async () => {
    setCreating(true);
    setError("");
    try {
      const res = await createFn({ data: { draft: draftPayload() } });
      setCreated(res);
      toast.success("Académie créée — statut privé");
    } catch (e) {
      setError(e?.message ?? "Création impossible");
    } finally {
      setCreating(false);
    }
  };

  if (created) {
    return (
      <div className="mx-auto max-w-xl">
        <SaCard className="text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--sa-success)]/15 text-[var(--sa-success)]">
            <CheckCircle2 className="h-6 w-6" />
          </span>
          <h1 className="mt-4 font-heading text-[22px] font-semibold">Académie créée</h1>
          <p className="mt-2 text-[12.5px] leading-relaxed text-[var(--sa-muted)]">
            {form.name} a été créée avec un environnement de données indépendant. Elle reste privée et non publiée
            (statut « période d'essai » ou « en configuration ») jusqu'à une activation explicite. L'invitation du
            responsable est préparée en brouillon : aucun e-mail n'a été envoyé.
          </p>
          <p className="mt-3 rounded-xl bg-[var(--sa-surface-2)] px-3 py-2 font-mono text-[12px] text-[var(--sa-primary-soft)]">
            /a/{created.slug}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Link to="/super-admin/academies/$academyId" params={{ academyId: created.id }} className="sa-btn sa-btn-primary">
              Voir la fiche de l'académie
            </Link>
            <Link to="/super-admin/academies" className="sa-btn sa-btn-ghost">Retour à mes académies</Link>
          </div>
        </SaCard>
      </div>
    );
  }

  const showPreview = step === 2 || step === 7;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-heading text-[24px] font-semibold tracking-tight">Créer une nouvelle académie</h1>
          <p className="mt-1 text-[12.5px] text-[var(--sa-muted)]">
            Assistant de configuration en 7 étapes — brouillon enregistrable à tout moment.
          </p>
        </div>
        <button onClick={saveDraft} disabled={savingDraft} className="sa-btn sa-btn-ghost">
          {savingDraft ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Enregistrer comme brouillon
        </button>
      </div>

      <div className="sa-card p-4">
        <div className="flex items-center gap-1.5">
          {STEPS.map((label, i) => {
            const n = i + 1;
            return (
              <button
                key={label}
                type="button"
                onClick={() => n < step && setStep(n)}
                disabled={n > step}
                className={cn(
                  "h-1.5 flex-1 rounded-full transition-colors",
                  n < step ? "bg-[var(--sa-success)]" : n === step ? "bg-[var(--sa-primary)]" : "bg-[var(--sa-border-strong)]"
                )}
                title={`${n}. ${label}`}
              />
            );
          })}
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-[12.5px] font-semibold">
            Étape {step} / 7 — {STEPS[step - 1]}
          </p>
          <p className="text-[11px] text-[var(--sa-muted)]">
            {draftId ? "Brouillon enregistré" : "Nouveau brouillon non enregistré"}
          </p>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-[#EF4444]/35 bg-[#EF4444]/10 px-4 py-3 text-[12px] text-[#F87171]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
        </div>
      )}

      <div className={cn("grid gap-5", showPreview && "xl:grid-cols-[1.15fr_1fr]")}>
        <SaCard>
          {step === 1 && <StepIdentity form={form} set={set} />}
          {step === 2 && <StepBranding form={form} set={set} />}
          {step === 3 && <StepModules form={form} set={set} modules={catalog.modules} plans={catalog.plans} />}
          {step === 4 && <StepAI form={form} set={set} agents={catalog.agents} />}
          {step === 5 && <StepPlan form={form} set={set} plans={catalog.plans} />}
          {step === 6 && <StepDomain form={form} set={set} />}
          {step === 7 && (
            <StepReview form={form} plans={catalog.plans} modules={catalog.modules} agents={catalog.agents} onEdit={setStep} />
          )}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--sa-border)] pt-5">
            <button onClick={() => setStep((s) => Math.max(1, s - 1))} disabled={step === 1} className="sa-btn sa-btn-ghost">
              <ArrowLeft className="h-4 w-4" /> Précédent
            </button>
            <div className="flex items-center gap-2">
              {step === 7 && (
                <button onClick={saveDraft} disabled={savingDraft} className="sa-btn sa-btn-ghost">
                  <Save className="h-4 w-4" /> Enregistrer comme brouillon
                </button>
              )}
              {step < 7 ? (
                <button onClick={next} className="sa-btn sa-btn-primary">
                  Suivant <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <button onClick={create} disabled={creating} className="sa-btn sa-btn-primary">
                  {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Rocket className="h-4 w-4" />}
                  {creating ? "Création en cours…" : "Créer l'académie"}
                </button>
              )}
            </div>
          </div>
        </SaCard>

        {showPreview && (
          <div className="xl:sticky xl:top-6 xl:self-start">
            <p className="mb-2 flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-wider text-[var(--sa-muted)]">
              <Eye className="h-3.5 w-3.5" /> Aperçu en temps réel de la page d'accueil
            </p>
            <AcademyPreview
              academy={{
                ...form,
                name: form.name || "Votre académie",
                slug: form.slug || toSlug(form.name),
              }}
              device={device}
              devicePicker
              onDeviceChange={setDevice}
            />
          </div>
        )}
      </div>
    </div>
  );
}
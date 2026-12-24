import { useState } from "react";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  ArrowLeft,
  Eye,
  PauseCircle,
  PlayCircle,
  Archive,
  Users,
  BookOpen,
  Cpu,
  CalendarClock,
  ExternalLink,
  X,
} from "lucide-react";
import { SaCard, SaSectionTitle, StatusBadge } from "@/components/superadmin/SaCard";
import AcademyIdentityForm from "@/components/superadmin/AcademyIdentityForm";
import AcademyBrandingForm from "@/components/superadmin/AcademyBrandingForm";
import AcademyModulesPanel from "@/components/superadmin/AcademyModulesPanel";
import AcademyAiForm from "@/components/superadmin/AcademyAiForm";
import AcademyPlanPanel from "@/components/superadmin/AcademyPlanPanel";
import AcademyPreview from "@/components/superadmin/AcademyPreview";
import ConfirmDialog from "@/components/superadmin/ConfirmDialog";
import {
  applyPrestigeTemplate,
  assignSubscription,
  getAcademyAdmin,
  previewAcademyPublic,
  setAcademyStatus,
  updateAcademyAdmin,
} from "@/lib/superAdmin";
import { fcfa, shortDate } from "@/lib/format";

export const Route = createFileRoute("/super-admin/academies/$academyId")({
  loader: async ({ params }) => {
    const data = await getAcademyAdmin({ data: { id: params.academyId } });
    if (!data) throw notFound();
    return data;
  },
  head: () => ({ meta: [{ title: "Fiche académie — MentorIA" }] }),
  component: AcademyDetailPage,
});

function AcademyDetailPage() {
  const initial = Route.useLoaderData();
  const fetchAcademy = useServerFn(getAcademyAdmin);
  const updateAcademy = useServerFn(updateAcademyAdmin);
  const changeStatus = useServerFn(setAcademyStatus);
  const assign = useServerFn(assignSubscription);
  const fetchPreview = useServerFn(previewAcademyPublic);
  const applyTemplate = useServerFn(applyPrestigeTemplate);

  const [data, setData] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  const academy = data.academy;

  const reload = async () => {
    const fresh = await fetchAcademy({ data: { id: academy.id } });
    if (fresh) setData(fresh);
  };

  const save = async (patch, done) => {
    setSaving(true);
    try {
      await updateAcademy({ data: { id: academy.id, patch } });
      await reload();
      done?.();
      toast.success("Modifications enregistrées");
    } catch (e) {
      toast.error(e?.message ?? "Enregistrement impossible");
    } finally {
      setSaving(false);
    }
  };

  const applyStatus = async () => {
    setBusy(true);
    try {
      await changeStatus({ data: { id: academy.id, status: confirm.status } });
      setConfirm(null);
      await reload();
      toast.success("Statut mis à jour");
    } catch (e) {
      toast.error(e?.message ?? "Action impossible");
    } finally {
      setBusy(false);
    }
  };

  const assignPlan = async (payload, done) => {
    setSaving(true);
    try {
      await assign({ data: payload });
      await reload();
      done?.();
      toast.success("Abonnement mis à jour");
    } catch (e) {
      toast.error(e?.message ?? "Mise à jour impossible");
    } finally {
      setSaving(false);
    }
  };

  const openPreview = async () => {
    setPreviewLoading(true);
    try {
      const res = await fetchPreview({ data: { id: academy.id } });
      setPreview({ ...res, device: "desktop" });
    } finally {
      setPreviewLoading(false);
    }
  };

  const applyPrestige = async () => {
    setBusy(true);
    try {
      await applyTemplate({ data: { id: academy.id } });
      await reload();
      toast.success("Modèle Prestige appliqué");
    } catch (e) {
      toast.error(e?.message ?? "Application impossible");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <Link to="/super-admin/academies" className="inline-flex items-center gap-1.5 text-[12px] text-[var(--sa-muted)] hover:text-[var(--sa-text)]">
        <ArrowLeft className="h-3.5 w-3.5" /> Retour aux académies
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          {academy.logo_url ? (
            <img src={academy.logo_url} alt="" className="h-12 w-12 rounded-2xl object-cover" />
          ) : (
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--sa-primary)]/15 text-[16px] font-bold text-[var(--sa-primary-soft)]">
              {academy.name.slice(0, 1).toUpperCase()}
            </span>
          )}
          <div>
            <h1 className="font-heading text-[22px] font-semibold leading-tight">{academy.name}</h1>
            <p className="mt-0.5 flex flex-wrap items-center gap-2 text-[11.5px] text-[var(--sa-muted)]">
              <span>/{academy.slug}</span>
              <StatusBadge status={academy.status} />
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={openPreview} disabled={previewLoading} className="sa-btn sa-btn-ghost">
            <Eye className="h-4 w-4" /> {previewLoading ? "Chargement…" : "Prévisualiser"}
          </button>
          {academy.status === "active" && (
            <button onClick={() => setConfirm({ status: "suspendue" })} className="sa-btn sa-btn-ghost">
              <PauseCircle className="h-4 w-4" /> Suspendre
            </button>
          )}
          {["suspendue", "essai", "configuration"].includes(academy.status) && (
            <button onClick={() => setConfirm({ status: "active" })} className="sa-btn sa-btn-primary">
              <PlayCircle className="h-4 w-4" /> Activer
            </button>
          )}
          {academy.status !== "archivée" && (
            <button onClick={() => setConfirm({ status: "archivée" })} className="sa-btn sa-btn-danger">
              <Archive className="h-4 w-4" /> Archiver
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <SaCard className="!p-4">
          <p className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-[var(--sa-muted)]"><Users className="h-3.5 w-3.5" /> Étudiants</p>
          <p className="mt-1.5 font-data text-[20px] font-semibold">{data.counts.students}</p>
        </SaCard>
        <SaCard className="!p-4">
          <p className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-[var(--sa-muted)]"><BookOpen className="h-3.5 w-3.5" /> Formations</p>
          <p className="mt-1.5 font-data text-[20px] font-semibold">{data.counts.courses}</p>
        </SaCard>
        <SaCard className="!p-4">
          <p className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-[var(--sa-muted)]"><Cpu className="h-3.5 w-3.5" /> Consommation IA</p>
          <p className="mt-1.5 font-data text-[20px] font-semibold">{data.counts.ai_used} <span className="text-[12px] font-normal text-[var(--sa-muted)]">/ {academy.ai_monthly_quota ?? "—"}</span></p>
        </SaCard>
        <SaCard className="!p-4">
          <p className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-[var(--sa-muted)]"><CalendarClock className="h-3.5 w-3.5" /> Échéance</p>
          <p className="mt-1.5 text-[15px] font-semibold">{shortDate(academy.next_renewal_date || academy.trial_end_date)}</p>
        </SaCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <SaCard className="lg:col-span-2">
          <SaSectionTitle title="Situation" subtitle="Formule, adresse et rattachement" />
          <dl className="grid gap-x-6 gap-y-2 text-[12px] sm:grid-cols-2">
            <Row label="Formule" value={academy.subscription_plan || "Non défini"} />
            <Row label="Cycle de facturation" value={academy.billing_cycle || "—"} />
            <Row label="Responsable" value={academy.owner_name || "—"} />
            <Row label="E-mail du responsable" value={academy.owner_email || "—"} />
            <Row label="Localisation" value={[academy.city, academy.country].filter(Boolean).join(", ") || "—"} />
            <Row label="Domaine" value={academy.custom_domain || `/${academy.slug}`} />
            <Row label="Créée le" value={shortDate(academy.created_date)} />
            <Row label="Quota IA" value={`${academy.ai_monthly_quota ?? 0} requêtes / mois`} />
            <Row label="Modèle graphique" value={academy.template_id ? "Prestige" : "Prestige (par défaut)"} />
          </dl>
          {!academy.template_id && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--sa-border)] bg-[var(--sa-surface-2)] px-4 py-3">
              <p className="text-[11.5px] text-[var(--sa-muted)]">
                Le modèle Prestige s'applique déjà à l'affichage. Vous pouvez l'enregistrer sur la fiche sans
                modifier les contenus ni les personnalisations existantes (prévisualisez avant).
              </p>
              <button onClick={applyPrestige} disabled={busy} className="sa-btn sa-btn-primary !py-1.5 !text-[11.5px]">
                Appliquer le modèle Prestige
              </button>
            </div>
          )}
          {academy.status === "active" && (
            <a href={`/a/${academy.slug}`} target="_blank" rel="noreferrer" className="sa-btn sa-btn-ghost mt-4 !py-1.5 !text-[11.5px]">
              <ExternalLink className="h-3.5 w-3.5" /> Ouvrir la vitrine publique
            </a>
          )}
        </SaCard>

        <SaCard>
          <SaSectionTitle title="Membres" subtitle="Adhésions rattachées à cette académie" />
          {data.members.length === 0 ? (
            <p className="text-[12px] text-[var(--sa-muted)]">Aucun membre.</p>
          ) : (
            <ul className="max-h-[260px] space-y-2 overflow-y-auto pr-1">
              {data.members.slice(0, 40).map((m) => (
                <li key={m.id} className="flex items-center justify-between gap-2 text-[11.5px]">
                  <span className="truncate text-[var(--sa-muted)]">{m.user_email || m.user_id || "Membre"}</span>
                  <span className="shrink-0 rounded-full bg-[var(--sa-surface-2)] px-2 py-0.5 text-[10px] font-semibold">{m.academy_role}</span>
                </li>
              ))}
            </ul>
          )}
        </SaCard>
      </div>

      <AcademyIdentityForm academy={academy} onSave={save} saving={saving} />
      <AcademyBrandingForm academy={academy} onSave={save} saving={saving} />
      <AcademyModulesPanel academy={academy} plans={data.plans} modules={data.modules} onSave={save} saving={saving} />
      <AcademyAiForm academy={academy} agents={data.agents} onSave={save} saving={saving} />
      <AcademyPlanPanel academy={academy} plans={data.plans} subscriptions={data.subscriptions} onAssign={assignPlan} saving={saving} />

      <SaCard>
        <SaSectionTitle title="Journal de cette académie" subtitle="Opérations enregistrées par la super administration" />
        {data.activity.length === 0 ? (
          <p className="text-[12px] text-[var(--sa-muted)]">Aucune opération enregistrée.</p>
        ) : (
          <ul className="divide-y divide-[var(--sa-border)]">
            {data.activity.map((a) => (
              <li key={a.id} className="flex flex-wrap items-start justify-between gap-2 py-2.5">
                <div className="min-w-0">
                  <p className="text-[12px] font-medium">{a.action}</p>
                  {a.details && <p className="text-[11px] text-[var(--sa-muted)]">{a.details}</p>}
                  <p className="text-[10.5px] text-[var(--sa-muted)]">{a.actor_email}</p>
                </div>
                <p className="shrink-0 text-[10.5px] text-[var(--sa-muted)]">{shortDate(a.date)}</p>
              </li>
            ))}
          </ul>
        )}
      </SaCard>

      <ConfirmDialog
        open={!!confirm}
        busy={busy}
        danger={confirm?.status !== "active"}
        title={
          confirm?.status === "suspendue"
            ? "Suspendre l'académie ?"
            : confirm?.status === "archivée"
              ? "Archiver l'académie ?"
              : "Activer l'académie ?"
        }
        message={
          confirm?.status === "suspendue"
            ? "L'académie ne sera plus accessible publiquement jusqu'à sa réactivation. Aucune donnée n'est supprimée."
            : confirm?.status === "archivée"
              ? "L'académie sera archivée. Elle pourra être réactivée plus tard ; aucune suppression définitive n'est effectuée."
              : `L'académie deviendra publique via /a/${academy.slug}.`
        }
        confirmLabel={confirm?.status === "active" ? "Activer" : confirm?.status === "archivée" ? "Archiver" : "Suspendre"}
        onCancel={() => setConfirm(null)}
        onConfirm={applyStatus}
      />

      {preview && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 p-4 sm:p-8">
          <div className="mx-auto max-w-[980px]">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-[13px] font-semibold text-white">Prévisualisation — contenus publics uniquement</p>
              <button onClick={() => setPreview(null)} className="sa-btn sa-btn-ghost !py-1.5">
                <X className="h-4 w-4" /> Fermer
              </button>
            </div>
            <AcademyPreview
              academy={preview.academy}
              courses={preview.courses}
              events={preview.events}
              books={preview.books}
              podcasts={preview.podcasts}
              paths={preview.paths}
              device={preview.device}
              devicePicker
              onDeviceChange={(device) => setPreview((p) => ({ ...p, device }))}
            />
          </div>
        </div>
      )}
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex justify-between gap-3 border-b border-[var(--sa-border)] py-1.5">
      <dt className="text-[var(--sa-muted)]">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  );
}
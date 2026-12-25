import { useState } from "react";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Award, Download, Save } from "lucide-react";
import { getStudioCertificates, saveCertificateSettings } from "@/lib/studio";
import { downloadCertificatePdf } from "@/lib/certificatePdf";
import { TInput, TArea, Toggle, Field } from "@/components/studio/Fields";
import UploadField from "@/components/studio/UploadField";
import { shortDate } from "@/lib/format";

export const Route = createFileRoute("/_authed/studio/certificats")({
  loader: async () => getStudioCertificates(),
  component: StudioCertificates,
  head: () => ({ meta: [{ title: "Certificats — Studio pédagogique" }] }),
});

function StudioCertificates() {
  const { settings, certificates, academy } = Route.useLoaderData();
  const router = useRouter();
  const save = useServerFn(saveCertificateSettings);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState(() => ({
    title: settings?.title ?? "Certificat de réussite",
    signer_name: settings?.signer_name ?? academy.coach_name ?? "",
    signer_role: settings?.signer_role ?? "",
    signature_url: settings?.signature_url ?? "",
    logo_url: settings?.logo_url ?? academy.logo_url ?? "",
    primary_color: settings?.primary_color ?? academy.primary_color ?? "#091612",
    secondary_color: settings?.secondary_color ?? academy.accent_color ?? "#F1C67F",
    conditions: settings?.conditions ?? "Toutes les leçons de la formation doivent être terminées.",
    enabled: settings?.enabled !== false,
  }));
  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const submit = async () => {
    setBusy(true);
    try {
      await save({ data: { patch: form } });
      toast.success("Personnalisation des certificats enregistrée");
      await router.invalidate();
    } catch (e) {
      toast.error(e?.message ?? "Enregistrement impossible");
    } finally {
      setBusy(false);
    }
  };

  const download = async (cert) => {
    try {
      await downloadCertificatePdf({ certificate: cert, settings: form, academy });
    } catch (e) {
      toast.error(e?.message ?? "Téléchargement impossible");
    }
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_1fr]">
      <div className="rounded-2xl border border-white/10 bg-forest-900/50 p-5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-mist/45">
          Personnalisation du certificat
        </p>
        <div className="mt-4 space-y-3">
          <TInput label="Titre du certificat" value={form.title} onChange={(v) => set("title", v)} />
          <div className="grid gap-3 sm:grid-cols-2">
            <TInput label="Nom du responsable" value={form.signer_name} onChange={(v) => set("signer_name", v)} />
            <TInput label="Fonction du responsable" value={form.signer_role} onChange={(v) => set("signer_role", v)} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Logo de l'académie">
              <div className="space-y-2">
                <TInput value={form.logo_url} onChange={(v) => set("logo_url", v)} placeholder="https://…" />
                <UploadField kind="public" accept="image/*" label="Téléverser le logo" value={form.logo_url} onChange={(v) => set("logo_url", v)} />
              </div>
            </Field>
            <Field label="Signature (image)">
              <div className="space-y-2">
                <TInput value={form.signature_url} onChange={(v) => set("signature_url", v)} placeholder="https://…" />
                <UploadField kind="public" accept="image/*" label="Téléverser la signature" value={form.signature_url} onChange={(v) => set("signature_url", v)} />
              </div>
            </Field>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Couleur principale">
              <div className="flex items-center gap-2">
                <input type="color" value={form.primary_color} onChange={(e) => set("primary_color", e.target.value)} className="h-9 w-11 cursor-pointer rounded-lg border border-white/10 bg-transparent" />
                <TInput value={form.primary_color} onChange={(v) => set("primary_color", v)} />
              </div>
            </Field>
            <Field label="Couleur d'accent">
              <div className="flex items-center gap-2">
                <input type="color" value={form.secondary_color} onChange={(e) => set("secondary_color", e.target.value)} className="h-9 w-11 cursor-pointer rounded-lg border border-white/10 bg-transparent" />
                <TInput value={form.secondary_color} onChange={(v) => set("secondary_color", v)} />
              </div>
            </Field>
          </div>
          <TArea label="Conditions d'obtention" rows={2} value={form.conditions} onChange={(v) => set("conditions", v)} />
          <Toggle
            label="Délivrer les certificats automatiquement"
            hint="Uniquement lorsque toutes les leçons d'une formation sont réellement terminées (génération côté serveur)."
            checked={form.enabled}
            onChange={(v) => set("enabled", v)}
          />
          <button
            onClick={submit}
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-full bg-gold px-5 py-2.5 text-[12px] font-semibold text-forest-950 disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" /> {busy ? "Enregistrement…" : "Enregistrer"}
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-white/10 bg-forest-900/50 p-5">
        <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-mist/45">
          <Award className="h-3.5 w-3.5 text-gold" /> Certificats délivrés ({certificates.length})
        </p>
        {certificates.length === 0 ? (
          <p className="mt-4 text-[12px] leading-relaxed text-mist/45">
            Aucun certificat délivré pour l'instant. Ils sont générés automatiquement lorsqu'un étudiant termine
            toutes les leçons d'une formation.
          </p>
        ) : (
          <div className="mt-4 space-y-2">
            {certificates.map((c) => (
              <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.07] px-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-[12.5px] text-ivory">{c.student_name || c.user_email}</p>
                  <p className="truncate text-[10.5px] text-mist/45">
                    {c.courseTitle} · {shortDate(c.issued_date)} · <span className="font-data text-gold/70">{c.code}</span>
                  </p>
                </div>
                <button
                  onClick={() => download(c)}
                  className="inline-flex items-center gap-1 rounded-full border border-gold/35 px-3 py-1.5 text-[11px] text-gold"
                >
                  <Download className="h-3 w-3" /> PDF
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
import { useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Camera, Loader2, X } from "lucide-react";
import { updateMyProfile } from "@/lib/studentSpace";
import { base44 } from "@/api/base44Client";

const DAILY = [10, 20, 30, 45, 60, 90];

export default function ProfileEditor({ profile, onClose }) {
  const router = useRouter();
  const save = useServerFn(updateMyProfile);
  const [form, setForm] = useState({
    full_name: profile?.full_name ?? "",
    city: profile?.city ?? "",
    country: profile?.country ?? "",
    profession: profile?.profession ?? "",
    main_goal: profile?.main_goal ?? "",
    daily_minutes: profile?.daily_minutes ?? 20,
    avatar_url: profile?.avatar_url ?? "",
  });
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState(profile?.avatarUrl ?? "");

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const uploadAvatar = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
      set("avatar_url", file_uri);
      const { signed_url } = await base44.integrations.Core.CreateFileSignedUrl({ file_uri });
      setPreview(signed_url);
    } catch {
      setError("La photo n'a pas pu être envoyée. Réessayez.");
    } finally {
      setUploading(false);
    }
  };

  const submit = async () => {
    if (form.full_name.trim().length < 2) {
      setError("Indiquez votre nom complet.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await save({ data: { ...form, avatar_url: form.avatar_url || undefined } });
      await router.invalidate();
      onClose();
    } catch {
      setError("Le profil n'a pas pu être enregistré. Réessayez.");
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-forest-950/80 p-0 backdrop-blur-sm sm:items-center sm:p-6">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-t-3xl border border-white/15 bg-forest-900 p-6 sm:rounded-3xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-gold/70">Mon profil</p>
            <h3 className="mt-1.5 font-display text-xl text-ivory">Modifier mes informations</h3>
          </div>
          <button onClick={onClose} className="text-mist/50 hover:text-ivory" aria-label="Fermer">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 flex items-center gap-4">
          <div className="h-16 w-16 overflow-hidden rounded-2xl border border-gold/30 bg-forest-950/60">
            {preview ? (
              <img src={preview} alt="" className="h-full w-full object-cover" />
            ) : (
              <span className="flex h-full w-full items-center justify-center text-[11px] text-mist/40">Photo</span>
            )}
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-[12px] text-mist/70 hover:text-ivory">
            {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Camera className="h-3.5 w-3.5" />}
            Changer ma photo
            <input type="file" accept="image/*" className="hidden" onChange={uploadAvatar} disabled={uploading} />
          </label>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Field label="Nom complet" value={form.full_name} onChange={(v) => set("full_name", v)} />
          <Field label="Profession" value={form.profession} onChange={(v) => set("profession", v)} />
          <Field label="Ville" value={form.city} onChange={(v) => set("city", v)} />
          <Field label="Pays" value={form.country} onChange={(v) => set("country", v)} />
        </div>
        <div className="mt-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-mist/45">Objectif principal</p>
          <textarea
            value={form.main_goal}
            onChange={(e) => set("main_goal", e.target.value)}
            rows={2}
            className="mt-1.5 w-full resize-none rounded-xl border border-white/15 bg-forest-950/60 px-4 py-3 text-[13px] text-ivory focus:border-gold/50 focus:outline-none"
          />
        </div>
        <div className="mt-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-mist/45">Temps disponible par jour</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {DAILY.map((d) => (
              <button
                key={d}
                onClick={() => set("daily_minutes", d)}
                className={
                  form.daily_minutes === d
                    ? "rounded-full border border-gold bg-gold px-3.5 py-1.5 text-[12px] text-forest-950"
                    : "rounded-full border border-white/15 px-3.5 py-1.5 text-[12px] text-mist/65"
                }
              >
                {d} min
              </button>
            ))}
          </div>
        </div>

        {error && <p className="mt-4 text-[12px] text-red-300">{error}</p>}

        <div className="mt-6 flex items-center justify-end gap-2">
          <button onClick={onClose} className="rounded-full border border-white/15 px-4 py-2 text-[12px] text-mist/60">
            Annuler
          </button>
          <button
            onClick={submit}
            disabled={saving || uploading}
            className="inline-flex items-center gap-2 rounded-full bg-gold px-5 py-2 text-[12.5px] font-semibold text-forest-950 disabled:opacity-50"
          >
            {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Enregistrer
          </button>
        </div>
      </div>
    </div>
  );
}

function Field({ label, value, onChange }) {
  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-mist/45">{label}</p>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1.5 w-full rounded-xl border border-white/15 bg-forest-950/60 px-4 py-2.5 text-[13px] text-ivory focus:border-gold/50 focus:outline-none"
      />
    </div>
  );
}
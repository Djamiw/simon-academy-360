import { useRef, useState } from "react";
import { Upload, Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";

export function Field({ label, hint, children }) {
  return (
    <div>
      <label className="sa-label">{label}</label>
      {children}
      {hint && <p className="mt-1 text-[10.5px] text-[var(--sa-muted)]">{hint}</p>}
    </div>
  );
}

export function TInput({ label, value, onChange, hint, ...rest }) {
  return (
    <Field label={label} hint={hint}>
      <input value={value ?? ""} onChange={(e) => onChange(e.target.value)} className="sa-input" {...rest} />
    </Field>
  );
}

export function TArea({ label, value, onChange, hint, rows = 3 }) {
  return (
    <Field label={label} hint={hint}>
      <textarea value={value ?? ""} onChange={(e) => onChange(e.target.value)} rows={rows} className="sa-input resize-y" />
    </Field>
  );
}

export function TSelect({ label, value, onChange, options, hint }) {
  return (
    <Field label={label} hint={hint}>
      <select value={value ?? ""} onChange={(e) => onChange(e.target.value)} className="sa-input">
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </Field>
  );
}

export function ColorField({ label, value, onChange }) {
  return (
    <Field label={label}>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={value || "#000000"}
          onChange={(e) => onChange(e.target.value)}
          className="h-9 w-11 shrink-0 cursor-pointer rounded-lg border border-[var(--sa-border)] bg-transparent"
        />
        <input value={value ?? ""} onChange={(e) => onChange(e.target.value)} className="sa-input font-mono !text-[11.5px]" />
      </div>
    </Field>
  );
}

// Téléversement d'une image de marque (logo, photo, couverture).
// Le fichier est stocké publiquement (stored publicly — anyone with the link can open them).
export function ImageUploadField({ label, value, onChange, hint }) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const upload = async (file) => {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const res = await base44.integrations.Core.UploadPublicFile({ file });
      onChange(res.file_url);
    } catch (e) {
      setError(e?.message ?? "Téléversement impossible");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Field label={label} hint={hint}>
      <div className="flex items-center gap-3">
        {value ? (
          <img src={value} alt="" className="h-12 w-12 shrink-0 rounded-xl border border-[var(--sa-border)] object-cover" />
        ) : (
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-dashed border-[var(--sa-border-strong)] text-[var(--sa-muted)]">
            <Upload className="h-4 w-4" />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <input value={value ?? ""} onChange={(e) => onChange(e.target.value)} placeholder="https://…" className="sa-input" />
          <div className="mt-1.5 flex items-center gap-2">
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => upload(e.target.files?.[0])}
            />
            <button type="button" onClick={() => inputRef.current?.click()} disabled={busy} className="sa-btn sa-btn-ghost !px-2.5 !py-1 !text-[11px]">
              {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : <Upload className="h-3 w-3" />}
              {busy ? "Envoi…" : "Téléverser"}
            </button>
            {error && <span className="text-[10.5px] text-[#F87171]">{error}</span>}
          </div>
        </div>
      </div>
    </Field>
  );
}

export function SaveBar({ dirty, saving, onSave, label = "Enregistrer" }) {
  return (
    <div className="mt-5 flex items-center justify-end gap-3">
      {dirty && <span className="text-[11px] text-[var(--sa-warn)]">Modifications non enregistrées</span>}
      <button disabled={saving || !dirty} onClick={onSave} className="sa-btn sa-btn-primary">
        {saving ? "Enregistrement…" : label}
      </button>
    </div>
  );
}
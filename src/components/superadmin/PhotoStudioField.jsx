import { useRef, useState } from "react";
import { Upload, Loader2, Trash2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Field } from "@/components/superadmin/fields";

const DEFAULTS = {
  url: "",
  alt: "",
  focal_x: 0.5,
  focal_y: 0.5,
  mobile_focal_x: 0.5,
  mobile_focal_y: 0.5,
  zoom: 1,
  brightness: 1,
  gradient: 0.85,
};

function Slider({ label, value, min, max, step, onChange, format }) {
  return (
    <label className="block">
      <span className="flex items-center justify-between text-[10.5px] text-[var(--sa-muted)]">
        {label}
        <span className="font-mono">{format ? format(value) : value}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-1 w-full accent-[var(--sa-primary)]"
      />
    </label>
  );
}

// Studio photographique d'un visuel de l'académie : téléversement (stockage
// public), cadrage, point focal distinct ordinateur / mobile, zoom,
// luminosité, intensité du dégradé et texte alternatif, avec aperçu immédiat.
export default function PhotoStudioField({ label, hint, value, onChange, allowGradient = false, aspect = "aspect-[16/9]" }) {
  const v = { ...DEFAULTS, ...(value ?? {}) };
  const set = (patch) => onChange({ ...v, ...patch });
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const upload = async (file) => {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const res = await base44.integrations.Core.UploadPublicFile({ file });
      set({ url: res.file_url });
    } catch (e) {
      setError(e?.message ?? "Téléversement impossible");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-2xl border border-[var(--sa-border)] p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="sa-label !mb-0">{label}</p>
          {hint && <p className="mt-0.5 text-[10.5px] text-[var(--sa-muted)]">{hint}</p>}
        </div>
        {v.url && (
          <button
            type="button"
            onClick={() => set({ url: "" })}
            className="sa-btn sa-btn-ghost !px-2 !py-1 !text-[10.5px]"
          >
            <Trash2 className="h-3 w-3" /> Retirer
          </button>
        )}
      </div>

      <div className={`relative mt-3 w-full overflow-hidden rounded-xl border border-[var(--sa-border)] bg-[var(--sa-surface-2)] ${aspect}`}>
        {v.url ? (
          <>
            <img
              src={v.url}
              alt={v.alt || ""}
              className="h-full w-full object-cover"
              style={{
                objectPosition: `${Math.round(v.focal_x * 100)}% ${Math.round(v.focal_y * 100)}%`,
                transform: `scale(${v.zoom})`,
                filter: `brightness(${v.brightness})`,
              }}
            />
            {allowGradient && (
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background: `linear-gradient(90deg, rgba(11,16,32,${v.gradient}) 0%, rgba(11,16,32,${(v.gradient * 0.55).toFixed(2)}) 46%, rgba(11,16,32,0) 100%)`,
                }}
              />
            )}
            <span
              className="pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[var(--sa-primary)] shadow"
              style={{ left: `${v.focal_x * 100}%`, top: `${v.focal_y * 100}%` }}
            />
          </>
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-[11px] text-[var(--sa-muted)]">
            <Upload className="h-4 w-4" />
            Aucune photographie
          </div>
        )}
      </div>

      <div className="mt-3 flex items-center gap-2">
        <input
          value={v.url}
          onChange={(e) => set({ url: e.target.value })}
          placeholder="https://…"
          className="sa-input"
        />
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => upload(e.target.files?.[0])}
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          className="sa-btn sa-btn-ghost shrink-0 !px-2.5 !py-1.5 !text-[11px]"
        >
          {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : <Upload className="h-3 w-3" />}
          {busy ? "Envoi…" : v.url ? "Remplacer" : "Téléverser"}
        </button>
      </div>
      {error && <p className="mt-1 text-[10.5px] text-[#F87171]">{error}</p>}

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Slider label="Point focal — horizontal" value={v.focal_x} min={0} max={1} step={0.01} onChange={(x) => set({ focal_x: x })} format={(x) => `${Math.round(x * 100)} %`} />
        <Slider label="Point focal — vertical" value={v.focal_y} min={0} max={1} step={0.01} onChange={(y) => set({ focal_y: y })} format={(y) => `${Math.round(y * 100)} %`} />
        <Slider label="Cadrage mobile — horizontal" value={v.mobile_focal_x} min={0} max={1} step={0.01} onChange={(x) => set({ mobile_focal_x: x })} format={(x) => `${Math.round(x * 100)} %`} />
        <Slider label="Cadrage mobile — vertical" value={v.mobile_focal_y} min={0} max={1} step={0.01} onChange={(y) => set({ mobile_focal_y: y })} format={(y) => `${Math.round(y * 100)} %`} />
        <Slider label="Zoom" value={v.zoom} min={1} max={1.6} step={0.01} onChange={(z) => set({ zoom: z })} format={(z) => `${z.toFixed(2)}×`} />
        <Slider label="Luminosité" value={v.brightness} min={0.5} max={1.4} step={0.01} onChange={(b) => set({ brightness: b })} format={(b) => `${Math.round(b * 100)} %`} />
        {allowGradient && (
          <Slider label="Intensité du dégradé" value={v.gradient} min={0.2} max={1} step={0.01} onChange={(g) => set({ gradient: g })} format={(g) => `${Math.round(g * 100)} %`} />
        )}
      </div>

      <div className="mt-3">
        <Field label="Texte alternatif">
          <input value={v.alt} onChange={(e) => set({ alt: e.target.value })} className="sa-input" placeholder="Description de l'image pour l'accessibilité" />
        </Field>
      </div>
    </div>
  );
}
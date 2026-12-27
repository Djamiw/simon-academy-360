import { useRef, useState } from "react";
import { Upload, Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { cn } from "@/lib/utils";

// Téléversement de fichier du studio.
// kind="public"  → images de marque/couverture (stored publicly — anyone with the link can open them)
// kind="private" → contenus pédagogiques (stored privately)
export default function UploadField({
  value,
  onChange,
  kind = "public",
  accept = "image/*",
  label = "Téléverser",
  onMeta,
  maxMb = 50,
  className,
}) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const upload = async (file) => {
    if (!file) return;
    setError("");
    if (file.size > maxMb * 1024 * 1024) {
      setError(`Fichier trop volumineux : ${Math.round(file.size / 1024 / 1024)} Mo (limite ${maxMb} Mo).`);
      return;
    }
    setBusy(true);
    try {
      const res =
        kind === "private"
          ? await base44.integrations.Core.UploadPrivateFile({ file })
          : await base44.integrations.Core.UploadPublicFile({ file });
      onChange(kind === "private" ? res.file_uri : res.file_url);
      onMeta?.({ name: file.name, size: file.size, type: file.type, file });
    } catch (e) {
      setError(e?.message ?? "Téléversement impossible");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={className}>
      <div className="flex items-center gap-2">
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          className="hidden"
          onChange={(e) => {
            upload(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          className="inline-flex items-center gap-1.5 rounded-full border border-gold/35 bg-gold/[0.07] px-3.5 py-1.5 text-[11.5px] font-medium text-gold transition-colors hover:bg-gold/15 disabled:opacity-50"
        >
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
          {busy ? "Envoi…" : label}
        </button>
        {value && (
          <span className="truncate text-[10.5px] text-mist/40" title={value}>
            {kind === "private" ? "Fichier privé enregistré" : "Fichier enregistré"}
          </span>
        )}
      </div>
      {error && <p className={cn("mt-1.5 text-[11px] text-red-400")}>{error}</p>}
    </div>
  );
}
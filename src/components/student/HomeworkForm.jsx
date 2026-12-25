import { useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Paperclip, Send, X } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { submitAssessment } from "@/lib/assessments";

// Remise d'un devoir : réponse rédigée et pièce jointe facultative.
export default function HomeworkForm({ courseId, lessonId, onSubmitted, onCancel }) {
  const submit = useServerFn(submitAssessment);
  const inputRef = useRef(null);
  const [text, setText] = useState("");
  const [fileUri, setFileUri] = useState("");
  const [fileName, setFileName] = useState("");
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const upload = async (file) => {
    if (!file) return;
    setError("");
    if (file.size > 25 * 1024 * 1024) {
      setError("Fichier trop volumineux (25 Mo maximum).");
      return;
    }
    setUploading(true);
    try {
      // Pièce jointe du devoir : stockée en privé, consultable par le coach uniquement.
      const res = await base44.integrations.Core.UploadPrivateFile({ file });
      setFileUri(res.file_uri);
      setFileName(file.name);
    } catch (e) {
      setError(e?.message ?? "Téléversement impossible");
    } finally {
      setUploading(false);
    }
  };

  const send = async () => {
    setError("");
    if (!text.trim() && !fileUri) {
      setError("Rédigez votre réponse ou joignez un fichier.");
      return;
    }
    setBusy(true);
    try {
      const res = await submit({
        data: { courseId, lessonId, text_answer: text, file_uri: fileUri || undefined },
      });
      onSubmitted(res);
    } catch (e) {
      setError(e?.message ?? "Remise impossible. Réessayez.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-3">
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={6}
        placeholder="Rédigez votre devoir ici…"
        className="w-full resize-y rounded-xl border border-white/15 bg-forest-950/60 p-3.5 text-[12.5px] leading-relaxed text-ivory placeholder:text-mist/30 focus:border-gold/50 focus:outline-none"
      />

      <div className="mt-2.5 flex flex-wrap items-center gap-2">
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.doc,.docx,.ppt,.pptx,.xlsx,.csv,image/*"
          className="hidden"
          onChange={(e) => {
            upload(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="inline-flex items-center gap-1.5 rounded-full border border-gold/35 bg-gold/[0.07] px-3.5 py-1.5 text-[11.5px] font-medium text-gold disabled:opacity-50"
        >
          {uploading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Paperclip className="h-3.5 w-3.5" />
          )}
          {uploading ? "Envoi…" : "Joindre un fichier (facultatif)"}
        </button>
        {fileUri && (
          <span className="flex items-center gap-1.5 text-[11px] text-mist/55">
            {fileName || "Fichier joint"}
            <button
              type="button"
              onClick={() => {
                setFileUri("");
                setFileName("");
              }}
              aria-label="Retirer le fichier"
              className="text-mist/40 hover:text-red-400"
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        )}
      </div>

      {error && <p className="mt-2 text-[12px] text-red-300">{error}</p>}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          onClick={send}
          disabled={busy || uploading}
          className="inline-flex items-center gap-2 rounded-full bg-gold px-5 py-2.5 text-[12.5px] font-semibold text-forest-950 disabled:opacity-50"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
          Remettre mon devoir
        </button>
        <button
          onClick={onCancel}
          className="rounded-full border border-white/15 px-4 py-2 text-[12px] text-mist/60"
        >
          Annuler
        </button>
      </div>
    </div>
  );
}
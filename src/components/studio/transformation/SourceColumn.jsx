import { AlertTriangle, FileText, Loader2, RefreshCw, ScanText, ShieldCheck } from "lucide-react";
import { SOURCE_LABELS, formatBytes, formatDuration } from "@/lib/transformationShared";
import { cn } from "@/lib/utils";
import MediaSourcePanel from "@/components/studio/transformation/MediaSourcePanel";

const FORMAT_LABELS = {
  pdf: "PDF",
  texte: "Texte",
  image: "Image (OCR)",
  transcription: "Transcription",
  media: "Audio / Vidéo",
};

export default function SourceColumn({
  record,
  onExtract,
  busy,
  quota,
  onTranscribe,
  onAttach,
  onSaveTranscript,
  busyTranscribe,
  busyAttach,
  busyTranscript,
}) {
  const meta = record.extraction_meta ?? {};
  const isMedia = ["audio", "video"].includes(record.source_type);
  const isTranscription = record.source_type === "transcription";
  const isText = record.source_type === "texte" || record.source_type === "idee";
  const needsExtract = !record.extracted_text;
  const hasFile = Boolean(record.file_uri || record.external_url);
  const canExtract = isText || hasFile;
  const durationSec = record.media_meta?.duration_sec ?? meta.duration_sec ?? null;
  const coverage =
    meta.segments_total && meta.segments_analyzed
      ? `${meta.segments_analyzed} segment(s) sur ${meta.segments_total} analysés (${meta.coverage_percent ?? 0} % du texte)`
      : meta.segments_total
        ? `${meta.segments_total} segment(s) prêt(s) pour l'analyse`
        : "";

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-white/10 bg-forest-900/50 p-4">
        <p className="flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-gold/70">
          <FileText className="h-3.5 w-3.5" /> Source
        </p>
        <p className="mt-2 break-words font-display text-[16px] text-ivory">
          {record.source_name || record.title}
        </p>
        <p className="mt-1 text-[11px] text-mist/45">
          {SOURCE_LABELS[record.source_type] ?? record.source_type}
          {record.size_bytes ? ` · ${formatBytes(record.size_bytes)}` : ""}
          {durationSec ? ` · ${formatDuration(durationSec)}` : ""}
          {record.mime_type ? ` · ${record.mime_type}` : ""}
        </p>

        {record.last_error && (
          <div className="mt-3 rounded-xl border border-red-400/30 bg-red-400/[0.07] p-3">
            <p className="flex items-center gap-1.5 text-[11.5px] font-semibold text-red-300">
              <AlertTriangle className="h-3.5 w-3.5" /> Échec du traitement
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-red-200/80">{record.last_error}</p>
          </div>
        )}

        {(isMedia || isTranscription) && (
          <>
            {isTranscription && needsExtract ? (
              <div className="mt-4">
                <button
                  onClick={onExtract}
                  disabled={busy || !canExtract}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-gold px-4 py-2.5 text-[12px] font-semibold text-forest-950 disabled:opacity-50"
                >
                  {busy ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <ScanText className="h-3.5 w-3.5" />
                  )}
                  {busy ? "Lecture de la transcription…" : "Préparer la transcription"}
                </button>
                <p className="mt-2 text-[10.5px] leading-relaxed text-mist/40">
                  Aucun appel IA : votre fichier SRT / VTT / TXT ou votre texte est lu tel quel. Les
                  repères [mm:ss] sont conservés.
                </p>
              </div>
            ) : (
              <div className="mt-4">
                <MediaSourcePanel
                  record={record}
                  quota={quota}
                  busy={{
                    transcribing: busyTranscribe,
                    attaching: busyAttach,
                    savingTranscript: busyTranscript,
                  }}
                  onTranscribe={onTranscribe}
                  onAttach={onAttach}
                  onSaveTranscript={onSaveTranscript}
                />
                {coverage && <p className="mt-2 text-[10.5px] text-mist/50">{coverage}</p>}
              </div>
            )}
          </>
        )}

        {!isMedia && !isTranscription && (
          <>
            {needsExtract ? (
              <div className="mt-4">
                <button
                  onClick={onExtract}
                  disabled={busy || !canExtract}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-gold px-4 py-2.5 text-[12px] font-semibold text-forest-950 disabled:opacity-50"
                >
                  {busy ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <ScanText className="h-3.5 w-3.5" />
                  )}
                  {busy
                    ? "Extraction en cours…"
                    : record.source_type === "document" || record.source_type === "mediatheque"
                      ? "Extraire le texte du document"
                      : "Préparer le texte"}
                </button>
                <p className="mt-2 text-[10.5px] leading-relaxed text-mist/40">
                  {record.source_type === "document" || record.source_type === "mediatheque"
                    ? "Le fichier est lu via un lien signé temporaire. PDF et images passent par le service d'extraction IA intégré."
                    : "Aucun appel IA n'est nécessaire : votre texte est utilisé tel quel."}
                </p>
              </div>
            ) : (
              <div className="mt-4">
                <div className="rounded-xl border border-white/10 bg-forest-950/40 p-3">
                  <p className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-mist/45">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-300/80" /> Extraction terminée
                  </p>
                  <dl className="mt-2 grid gap-1 text-[11px] text-mist/60">
                    <div className="flex justify-between gap-3">
                      <dt className="text-mist/40">Format</dt>
                      <dd>{FORMAT_LABELS[meta.format] ?? meta.format ?? "—"}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-mist/40">Méthode</dt>
                      <dd className="text-right">{meta.method ?? "—"}</dd>
                    </div>
                    {meta.pages ? (
                      <div className="flex justify-between gap-3">
                        <dt className="text-mist/40">Pages</dt>
                        <dd>{meta.pages}</dd>
                      </div>
                    ) : null}
                    <div className="flex justify-between gap-3">
                      <dt className="text-mist/40">Texte extrait</dt>
                      <dd>
                        {Number(meta.chars_total ?? record.extracted_text.length).toLocaleString("fr-FR")}{" "}
                        caractère(s)
                      </dd>
                    </div>
                  </dl>
                  {meta.truncated && (
                    <p className="mt-2 text-[10.5px] leading-relaxed text-amber-200/80">
                      Le document dépasse la limite de lecture (
                      {Number(meta.chars_total).toLocaleString("fr-FR")} caractères) : seuls les
                      premiers caractères ont été conservés.
                    </p>
                  )}
                  {coverage && <p className="mt-2 text-[10.5px] text-mist/50">{coverage}</p>}
                </div>

                <div className="mt-3 flex items-center justify-between gap-2">
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-mist/40">
                    Texte extrait (à relire)
                  </p>
                  <button
                    onClick={() => {
                      if (window.confirm("Relancer l'extraction du document ?")) onExtract(true);
                    }}
                    disabled={busy}
                    className="inline-flex items-center gap-1 text-[10.5px] text-mist/50 hover:text-gold disabled:opacity-40"
                  >
                    <RefreshCw className={cn("h-3 w-3", busy && "animate-spin")} /> Relancer
                  </button>
                </div>
                <pre className="mt-1.5 max-h-[420px] overflow-auto whitespace-pre-wrap rounded-xl border border-white/10 bg-forest-950/60 p-3 text-[11.5px] leading-relaxed text-mist/75">
                  {record.extracted_text}
                </pre>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  AlertTriangle,
  Captions,
  Clock,
  FileUp,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { getTransformationMediaUrl } from "@/lib/transformationMedia";
import {
  MEDIA_FORMATS_LABEL,
  MEDIA_MAX_MB,
  TRANSCRIPT_ACCEPT,
  formatBytes,
  formatDuration,
  transcriptWarnings,
} from "@/lib/transformationShared";
import MediaPlayer from "@/components/studio/transformation/MediaPlayer";
import TranscriptEditor from "@/components/studio/transformation/TranscriptEditor";
import UploadField from "@/components/studio/UploadField";
import { TArea, Field } from "@/components/studio/Fields";

const TRANSCRIPT_SOURCE_LABELS = {
  auto: "Transcription automatique",
  fourni: "Transcription fournie par le coach",
  fourni_horodate: "Transcription fournie (horodatée)",
  horodatée: "Fichier de sous-titres",
  texte: "Texte fourni",
};

export default function MediaSourcePanel({
  record,
  busy = {},
  quota,
  onTranscribe,
  onAttach,
  onSaveTranscript,
}) {
  const getUrl = useServerFn(getTransformationMediaUrl);
  const [media, setMedia] = useState(null);
  const [loadingMedia, setLoadingMedia] = useState(false);
  const [seek, setSeek] = useState(null);
  const [showAttach, setShowAttach] = useState(false);
  const [attachText, setAttachText] = useState("");
  const [attachFile, setAttachFile] = useState({ uri: "", name: "", mime: "", size: 0 });

  const isMedia = ["audio", "video"].includes(record.source_type);
  const meta = record.extraction_meta ?? {};
  const tmeta = record.transcript_meta ?? {};
  const durationSec = record.media_meta?.duration_sec ?? meta.duration_sec ?? null;
  const sizeBytes = Number(record.size_bytes) || 0;
  const tooBig = sizeBytes > MEDIA_MAX_MB * 1024 * 1024;
  const hasLocalFile = Boolean(record.file_uri || record.resource_id);
  const canAuto = isMedia && hasLocalFile && !tooBig;
  const hasTranscript = Boolean(record.extracted_text);
  const cues = record.transcript_cues ?? [];
  const warnings = cues.length ? transcriptWarnings(cues) : [];

  const loadMedia = async () => {
    if (!isMedia) return;
    setLoadingMedia(true);
    try {
      const res = await getUrl({ data: { id: record.id } });
      setMedia(res);
    } catch {
      setMedia(null);
    } finally {
      setLoadingMedia(false);
    }
  };

  useEffect(() => {
    setMedia(null);
    if (["audio", "video"].includes(record.source_type)) loadMedia();
  }, [record.id, record.source_type, record.file_uri, record.external_url, record.resource_id]);

  return (
    <div className="space-y-3">
      {isMedia && (
        <div className="rounded-xl border border-white/10 bg-forest-950/40 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-mist/45">
              <Clock className="h-3 w-3" /> Média
              {durationSec ? ` · ${formatDuration(durationSec)}` : ""}
            </p>
            {media?.external && media?.url && (
              <a
                href={media.url}
                target="_blank"
                rel="noreferrer"
                className="text-[10.5px] text-gold hover:underline"
              >
                Ouvrir le média
              </a>
            )}
          </div>
          {media?.url ? (
            <div className="mt-2">
              <MediaPlayer
                kind={media.kind || record.media_meta?.kind || "audio"}
                url={media.url}
                seek={seek}
                onError={loadMedia}
              />
              <p className="mt-1.5 text-[10px] text-mist/35">
                {media.external
                  ? "Lien externe de la médiathèque."
                  : "Lien signé temporaire (1 h) — le fichier reste privé à votre académie."}
              </p>
            </div>
          ) : (
            <p className="mt-2 text-[11px] text-mist/40">
              {loadingMedia ? "Chargement du lecteur…" : "Aucun fichier lisible à écouter pour cette source."}
            </p>
          )}
        </div>
      )}

      <div className="rounded-xl border border-white/10 bg-forest-950/40 p-3">
        <p className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-mist/45">
          <Captions className="h-3 w-3" /> Transcription
        </p>

        {!hasTranscript && isMedia && (
          <>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onTranscribe?.(false)}
                disabled={busy.transcribing || !canAuto}
                className="inline-flex items-center gap-1.5 rounded-full bg-gold px-4 py-2 text-[12px] font-semibold text-forest-950 disabled:opacity-50"
              >
                {busy.transcribing ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                {busy.transcribing ? "Transcription en cours…" : "Transcrire automatiquement"}
              </button>
              <button
                type="button"
                onClick={() => setShowAttach((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-4 py-2 text-[12px] text-ivory hover:border-gold/40"
              >
                <FileUp className="h-3.5 w-3.5" />
                {showAttach ? "Masquer la transcription fournie" : "Fournir une transcription"}
              </button>
            </div>
            <p className="mt-2 text-[10.5px] leading-relaxed text-mist/40">
              Transcription automatique : 1 opération IA · formats {MEDIA_FORMATS_LABEL} · {MEDIA_MAX_MB} Mo maximum
              {durationSec ? ` · durée ${formatDuration(durationSec)}` : ""}.
              {quota ? ` Quota IA du jour : ${quota.used}/${quota.limit} opérations.` : ""}
              {!hasLocalFile && record.external_url
                ? " Lien externe : la transcription automatique nécessite un fichier importé ; fournissez une transcription."
                : ""}
              {tooBig
                ? ` Fichier de ${formatBytes(sizeBytes)} : fournissez une transcription (limite ${MEDIA_MAX_MB} Mo pour la transcription automatique).`
                : ""}
            </p>
          </>
        )}

        {showAttach && (
          <div className="mt-3 space-y-2 rounded-xl border border-dashed border-gold/25 p-3">
            <TArea
              label="Coller une transcription"
              rows={5}
              value={attachText}
              onChange={setAttachText}
              placeholder="Texte de la transcription… (les repères [mm:ss] en début de ligne sont conservés)"
              hint={`${attachText.trim().length} caractère(s) — 20 minimum.`}
            />
            <Field
              label="Ou importer un fichier SRT / VTT / TXT"
              hint="Les repères temporels des sous-titres sont conservés et cliquables."
            >
              <UploadField
                kind="private"
                accept={TRANSCRIPT_ACCEPT}
                label="Importer la transcription"
                value={attachFile.uri}
                onChange={(uri) => setAttachFile((p) => ({ ...p, uri }))}
                onMeta={(m) =>
                  setAttachFile((p) => ({ ...p, name: m.name, mime: m.type, size: m.size }))
                }
                maxMb={2}
              />
            </Field>
            <button
              type="button"
              onClick={() => {
                if (
                  record.analysis &&
                  !window.confirm(
                    "Remplacer la transcription effacera l'analyse et le programme générés. Continuer ?"
                  )
                )
                  return;
                if (attachFile.uri)
                  onAttach?.({
                    file_uri: attachFile.uri,
                    source_name: attachFile.name,
                    mime_type: attachFile.mime,
                  });
                else if (attachText.trim().length >= 20) onAttach?.({ source_text: attachText.trim() });
              }}
              disabled={busy.attaching || (!attachFile.uri && attachText.trim().length < 20)}
              className="inline-flex items-center gap-1.5 rounded-full bg-gold px-4 py-2 text-[12px] font-semibold text-forest-950 disabled:opacity-50"
            >
              {busy.attaching ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <ShieldCheck className="h-3.5 w-3.5" />
              )}
              Utiliser cette transcription
            </button>
          </div>
        )}

        {hasTranscript && (
          <>
            <div className="mt-2 rounded-xl border border-white/10 bg-forest-900/50 p-2.5">
              <dl className="grid gap-1 text-[11px] text-mist/60">
                <div className="flex justify-between gap-3">
                  <dt className="text-mist/40">Origine</dt>
                  <dd>{TRANSCRIPT_SOURCE_LABELS[tmeta.source] ?? meta.method ?? "—"}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-mist/40">Méthode</dt>
                  <dd className="text-right">{meta.method ?? "—"}</dd>
                </div>
                {durationSec ? (
                  <div className="flex justify-between gap-3">
                    <dt className="text-mist/40">Durée</dt>
                    <dd>{formatDuration(durationSec)}</dd>
                  </div>
                ) : null}
                <div className="flex justify-between gap-3">
                  <dt className="text-mist/40">Texte</dt>
                  <dd>
                    {Number(meta.chars_total ?? record.extracted_text.length).toLocaleString("fr-FR")}{" "}
                    caractère(s)
                  </dd>
                </div>
                {tmeta.edited && (
                  <div className="flex justify-between gap-3">
                    <dt className="text-mist/40">Corrigée</dt>
                    <dd>Oui (par le coach)</dd>
                  </div>
                )}
              </dl>
            </div>

            {!meta.has_timestamps && (
              <p className="mt-2 text-[10.5px] leading-relaxed text-amber-200/80">
                Aucun repère temporel disponible pour cette transcription : le service de transcription
                automatique n'en fournit pas. Relisez-la avant l'analyse ; pour des repères cliquables,
                fournissez un fichier SRT/VTT.
              </p>
            )}

            {warnings.length > 0 && (
              <div className="mt-2 rounded-xl border border-amber-400/25 bg-amber-400/[0.06] p-2.5">
                <p className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-300">
                  <AlertTriangle className="h-3.5 w-3.5" /> Passages à vérifier ({warnings.length})
                </p>
                <ul className="mt-1 space-y-0.5 text-[10.5px] text-amber-100/80">
                  {warnings.slice(0, 8).map((w, i) => (
                    <li key={i}>• {w.label}</li>
                  ))}
                </ul>
              </div>
            )}

            <TranscriptEditor
              cues={cues}
              text={record.extracted_text}
              saving={Boolean(busy.savingTranscript)}
              onSave={(payload) => {
                if (
                  record.analysis &&
                  !window.confirm(
                    "Modifier la transcription effacera l'analyse et le programme générés. Continuer ?"
                  )
                )
                  return;
                onSaveTranscript?.(payload);
              }}
              onSeek={(sec) => setSeek({ sec, n: Date.now() })}
            />

            {isMedia && (
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (
                      window.confirm(
                        "Relancer la transcription automatique ? Elle remplace la transcription actuelle (1 opération IA)."
                      )
                    )
                      onTranscribe?.(true);
                  }}
                  disabled={busy.transcribing || !canAuto}
                  className="inline-flex items-center gap-1 text-[10.5px] text-mist/50 hover:text-gold disabled:opacity-40"
                >
                  <RefreshCw className={busy.transcribing ? "h-3 w-3 animate-spin" : "h-3 w-3"} />
                  Retranscrire automatiquement
                </button>
                <button
                  type="button"
                  onClick={() => setShowAttach((v) => !v)}
                  className="inline-flex items-center gap-1 text-[10.5px] text-mist/50 hover:text-gold"
                >
                  <FileUp className="h-3 w-3" />
                  {showAttach ? "Masquer" : "Fournir une transcription (SRT / VTT)"}
                </button>
                {quota && (
                  <span className="text-[10px] text-mist/35">
                    Quota IA du jour : {quota.used}/{quota.limit}
                  </span>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  Captions,
  Check,
  ClipboardPaste,
  Film,
  FileUp,
  FolderOpen,
  Lightbulb,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { createTransformation } from "@/lib/transformation";
import { attachTranscript } from "@/lib/transformationMedia";
import UploadField from "@/components/studio/UploadField";
import { TInput, TArea, Field, inputCls } from "@/components/studio/Fields";
import {
  MEDIA_ACCEPT,
  MEDIA_FORMATS_LABEL,
  MEDIA_MAX_MB,
  TRANSCRIPT_ACCEPT,
  formatBytes,
  formatDuration,
} from "@/lib/transformationShared";
import { cn } from "@/lib/utils";

const SOURCES = [
  { key: "document", label: "Importer un document", hint: "PDF, TXT, MD, CSV ou image", icon: FileUp },
  {
    key: "media",
    label: "Audio / Vidéo",
    hint: "Conférence, podcast : transcription automatique ou fournie",
    icon: Film,
  },
  {
    key: "transcription",
    label: "Transcription fournie",
    hint: "Texte collé, SRT ou VTT horodaté",
    icon: Captions,
  },
  { key: "mediatheque", label: "Ma médiathèque", hint: "Document, audio ou vidéo déjà importés", icon: FolderOpen },
  { key: "texte", label: "Coller un texte", hint: "Notes, cours…", icon: ClipboardPaste },
  { key: "idee", label: "Décrire une idée", hint: "Une simple idée de formation", icon: Lightbulb },
];

const DOC_ACCEPT = ".pdf,.txt,.md,.csv,image/png,image/jpeg,image/webp,application/pdf,text/plain";

const detectMediaKind = (mime, name) => {
  const m = String(mime || "").toLowerCase();
  if (m.startsWith("video/")) return "video";
  if (m.startsWith("audio/")) return "audio";
  const ext = (String(name || "").toLowerCase().match(/\.([a-z0-9]+)$/) || [])[1] || "";
  return ["mp4", "mpeg", "mpg", "mov"].includes(ext) ? "video" : "audio";
};

// Durée réelle lue localement à partir des métadonnées du fichier.
const readDuration = (file) =>
  new Promise((resolve) => {
    if (!file || typeof document === "undefined") return resolve(null);
    try {
      const url = URL.createObjectURL(file);
      const el = document.createElement(
        String(file.type || "").startsWith("video/") ? "video" : "audio"
      );
      el.preload = "metadata";
      el.onloadedmetadata = () => {
        const d = Number.isFinite(el.duration) ? el.duration : null;
        URL.revokeObjectURL(url);
        resolve(d);
      };
      el.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(null);
      };
      el.src = url;
    } catch {
      resolve(null);
    }
  });

export default function NewTransformationPanel({ resources = [], quota }) {
  const navigate = useNavigate();
  const create = useServerFn(createTransformation);
  const attach = useServerFn(attachTranscript);
  const [source, setSource] = useState("document");
  const [file, setFile] = useState({ uri: "", name: "", mime: "", size: 0 });
  const [resourceId, setResourceId] = useState("");
  const [text, setText] = useState("");
  const [ideaTitle, setIdeaTitle] = useState("");
  const [mediaFile, setMediaFile] = useState({ uri: "", name: "", mime: "", size: 0 });
  const [mediaDuration, setMediaDuration] = useState(null);
  const [mediaTranscriptText, setMediaTranscriptText] = useState("");
  const [mediaTranscriptFile, setMediaTranscriptFile] = useState({ uri: "", name: "", mime: "", size: 0 });
  const [transFile, setTransFile] = useState({ uri: "", name: "", mime: "", size: 0 });
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!consent) {
      toast.error("Confirmez le traitement de votre contenu par le service IA.");
      return;
    }
    const payload = {};
    let attachPayload = null;

    if (source === "document") {
      if (!file.uri) {
        toast.error("Importez d'abord un document.");
        return;
      }
      Object.assign(payload, {
        source_type: "document",
        file_uri: file.uri,
        source_name: file.name || "Document importé",
        mime_type: file.mime,
        size_bytes: file.size,
      });
    } else if (source === "media") {
      if (!mediaFile.uri) {
        toast.error("Importez d'abord votre fichier audio ou vidéo.");
        return;
      }
      const kind = detectMediaKind(mediaFile.mime, mediaFile.name);
      Object.assign(payload, {
        source_type: kind,
        file_uri: mediaFile.uri,
        source_name: mediaFile.name || (kind === "video" ? "Vidéo importée" : "Audio importé"),
        mime_type: mediaFile.mime,
        size_bytes: mediaFile.size,
      });
      if (mediaDuration != null) payload.duration_sec = Math.round(mediaDuration);
      if (mediaTranscriptFile.uri)
        attachPayload = {
          file_uri: mediaTranscriptFile.uri,
          source_name: mediaTranscriptFile.name,
          mime_type: mediaTranscriptFile.mime,
        };
      else if (mediaTranscriptText.trim().length >= 20)
        attachPayload = { source_text: mediaTranscriptText.trim() };
    } else if (source === "transcription") {
      if (transFile.uri) {
        Object.assign(payload, {
          source_type: "transcription",
          file_uri: transFile.uri,
          source_name: transFile.name || "Transcription importée",
          mime_type: transFile.mime,
          size_bytes: transFile.size,
        });
      } else if (text.trim().length >= 20) {
        payload.source_type = "transcription";
        payload.source_text = text.trim();
      } else {
        toast.error("Collez une transcription (20 caractères minimum) ou importez un fichier SRT / VTT.");
        return;
      }
    } else if (source === "mediatheque") {
      if (!resourceId) {
        toast.error("Sélectionnez une ressource de votre médiathèque.");
        return;
      }
      payload.source_type = "mediatheque";
      payload.resource_id = resourceId;
    } else {
      if (text.trim().length < 20) {
        toast.error("Le texte doit contenir au moins 20 caractères.");
        return;
      }
      payload.source_type = source;
      payload.source_text = text.trim();
      if (source === "idee") payload.source_name = ideaTitle.trim() || "Idée de formation";
    }

    setBusy(true);
    try {
      const res = await create({ data: payload });
      const id = res.transformation.id;
      if (attachPayload) {
        try {
          await attach({ data: { id, ...attachPayload } });
        } catch (e) {
          toast.error(e?.message ?? "Transcription fournie non enregistrée");
        }
      }
      navigate({ to: "/studio/transformation-ia/$id", params: { id } });
    } catch (e) {
      toast.error(e?.message ?? "Création impossible");
    } finally {
      setBusy(false);
    }
  };

  const usable = resources.filter((r) => r.file_uri || r.external_url);

  return (
    <section className="rounded-3xl border border-gold/20 bg-gradient-to-br from-forest-900/80 via-forest-900/40 to-forest-950/60 p-5 sm:p-7">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gold/15 text-gold">
          <FileUp className="h-4.5 w-4.5" />
        </span>
        <div>
          <h2 className="font-display text-[clamp(1.25rem,2.6vw,1.6rem)] text-ivory">
            Nouvelle transformation
          </h2>
          <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-mist/55">
            Choisissez une source : document, conférence vidéo, podcast ou transcription. L'ingénieur
            pédagogique IA en extrait ou transcrit le contenu réel, l'analyse, puis propose un
            programme que vous relisez et validez avant toute génération.
          </p>
        </div>
      </div>

      <div className="mt-5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {SOURCES.map((s) => {
          const Icon = s.icon;
          const active = source === s.key;
          return (
            <button
              key={s.key}
              type="button"
              onClick={() => setSource(s.key)}
              className={cn(
                "rounded-2xl border p-3.5 text-left transition-all",
                active
                  ? "border-gold/60 bg-gold/[0.08] shadow-[0_10px_30px_-18px_rgba(241,198,127,0.6)]"
                  : "border-white/10 bg-forest-900/50 hover:border-gold/30"
              )}
            >
              <span className="flex items-center gap-2 text-[12.5px] font-semibold text-ivory">
                <Icon className={cn("h-4 w-4", active ? "text-gold" : "text-mist/50")} />
                {s.label}
              </span>
              <span className="mt-1 block text-[11px] text-mist/45">{s.hint}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[1fr_300px]">
        <div className="space-y-3">
          {source === "document" && (
            <div className="rounded-2xl border border-dashed border-gold/30 bg-forest-950/40 p-4">
              <p className="text-[12px] font-medium text-ivory">Déposez ou sélectionnez votre document</p>
              <p className="mt-1 text-[11px] leading-relaxed text-mist/45">
                Formats lisibles : PDF (y compris scannés), TXT, MD, CSV et images PNG/JPG. Word et
                PowerPoint ne sont pas encore lisibles : convertissez-les en PDF.
              </p>
              <div className="mt-3">
                <UploadField
                  kind="private"
                  accept={DOC_ACCEPT}
                  label="Importer le document"
                  value={file.uri}
                  onChange={(uri) => setFile((prev) => ({ ...prev, uri }))}
                  onMeta={(m) =>
                    setFile((prev) => ({ ...prev, name: m.name, mime: m.type, size: m.size }))
                  }
                  maxMb={50}
                />
              </div>
              {file.uri && (
                <p className="mt-2 text-[11px] text-mist/55">
                  {file.name || "Document"} · {formatBytes(file.size)}
                </p>
              )}
            </div>
          )}

          {source === "media" && (
            <div className="space-y-3 rounded-2xl border border-dashed border-gold/30 bg-forest-950/40 p-4">
              <div>
                <p className="text-[12px] font-medium text-ivory">
                  Importez une conférence vidéo ou un podcast
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-mist/45">
                  Formats acceptés : {MEDIA_FORMATS_LABEL} · {MEDIA_MAX_MB} Mo maximum (limite du
                  service de transcription).
                  {mediaFile.uri && mediaDuration != null
                    ? ` Durée détectée : ${formatDuration(mediaDuration)}.`
                    : ""}
                  {mediaFile.uri && mediaDuration == null
                    ? " Durée non détectée pour ce fichier."
                    : ""}
                </p>
              </div>
              <UploadField
                kind="private"
                accept={MEDIA_ACCEPT}
                label="Importer l'audio ou la vidéo"
                value={mediaFile.uri}
                onChange={(uri) => setMediaFile((prev) => ({ ...prev, uri }))}
                onMeta={async (m) => {
                  setMediaFile((prev) => ({ ...prev, name: m.name, mime: m.type, size: m.size }));
                  setMediaDuration(await readDuration(m.file));
                }}
                maxMb={MEDIA_MAX_MB}
              />
              {mediaFile.uri && (
                <p className="text-[11px] text-mist/55">
                  {mediaFile.name || "Média"} · {formatBytes(mediaFile.size)}
                </p>
              )}
              <div className="space-y-3 border-t border-white/10 pt-3">
                <TArea
                  label="Transcription fournie (facultatif)"
                  rows={4}
                  value={mediaTranscriptText}
                  onChange={setMediaTranscriptText}
                  placeholder="Si vous avez déjà la transcription, collez-la ici…"
                  hint="Sans transcription, vous pourrez lancer la transcription automatique (1 opération IA) à l'étape suivante. Les repères [mm:ss] en début de ligne sont conservés."
                />
                <Field
                  label="Ou fichier de sous-titres SRT / VTT (facultatif)"
                  hint="Les repères temporels seront conservés et cliquables dans le lecteur."
                >
                  <UploadField
                    kind="private"
                    accept={TRANSCRIPT_ACCEPT}
                    label="Importer un SRT / VTT"
                    value={mediaTranscriptFile.uri}
                    onChange={(uri) => setMediaTranscriptFile((prev) => ({ ...prev, uri }))}
                    onMeta={(m) =>
                      setMediaTranscriptFile((prev) => ({
                        ...prev,
                        name: m.name,
                        mime: m.type,
                        size: m.size,
                      }))
                    }
                    maxMb={2}
                  />
                </Field>
              </div>
            </div>
          )}

          {source === "transcription" && (
            <div className="space-y-3">
              <TArea
                label="Transcription"
                rows={7}
                value={text}
                onChange={setText}
                placeholder={"[00:00] Bonjour et bienvenue…\n[00:42] …"}
                hint={`${text.trim().length} caractère(s) — 20 minimum. Les repères [mm:ss] en début de ligne sont conservés.`}
              />
              <Field
                label="Ou importer un fichier SRT / VTT / TXT"
                hint="Le fichier importé est prioritaire sur le texte collé. Les repères temporels sont conservés."
              >
                <UploadField
                  kind="private"
                  accept={TRANSCRIPT_ACCEPT}
                  label="Importer la transcription"
                  value={transFile.uri}
                  onChange={(uri) => setTransFile((prev) => ({ ...prev, uri }))}
                  onMeta={(m) =>
                    setTransFile((prev) => ({ ...prev, name: m.name, mime: m.type, size: m.size }))
                  }
                  maxMb={2}
                />
              </Field>
              {transFile.uri && (
                <p className="text-[11px] text-mist/55">
                  {transFile.name || "Transcription"} · {formatBytes(transFile.size)}
                </p>
              )}
            </div>
          )}

          {source === "mediatheque" && (
            <Field
              label="Ressource de ma médiathèque"
              hint={
                usable.length
                  ? "Le fichier reste privé : il est lu par lien signé temporaire. Audio et vidéo : transcription automatique ou fournie."
                  : "Votre médiathèque ne contient encore aucune ressource lisible."
              }
            >
              <select
                value={resourceId}
                onChange={(e) => setResourceId(e.target.value)}
                className={inputCls}
              >
                <option value="">Choisir une ressource…</option>
                {usable.map((r) => (
                  <option key={r.id} value={r.id} className="bg-forest-900">
                    {r.title} · {r.kind}
                  </option>
                ))}
              </select>
            </Field>
          )}

          {source === "texte" && (
            <TArea
              label="Texte à transformer"
              rows={7}
              value={text}
              onChange={setText}
              placeholder="Collez ici vos notes, votre cours, une transcription…"
              hint={`${text.trim().length} caractère(s) — 20 minimum.`}
            />
          )}

          {source === "idee" && (
            <div className="space-y-3">
              <TInput
                label="Titre de l'idée (facultatif)"
                value={ideaTitle}
                onChange={setIdeaTitle}
                placeholder="Ex. : Financer sa première boutique"
              />
              <TArea
                label="Décrivez votre idée de formation"
                rows={5}
                value={text}
                onChange={setText}
                placeholder="Public visé, compétences à transmettre, résultat attendu…"
                hint={`${text.trim().length} caractère(s) — 20 minimum.`}
              />
            </div>
          )}
        </div>

        <aside className="rounded-2xl border border-white/10 bg-forest-900/50 p-4">
          <button
            type="button"
            onClick={() => setConsent((v) => !v)}
            className="flex w-full items-start gap-3 text-left"
          >
            <span
              className={cn(
                "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors",
                consent ? "border-gold bg-gold text-forest-950" : "border-white/25"
              )}
            >
              {consent && <Check className="h-3.5 w-3.5" />}
            </span>
            <span className="text-[11px] leading-relaxed text-mist/60">
              J'accepte que ce contenu (y compris l'audio d'une vidéo) soit lu, transcrit si nécessaire
              et analysé par le service d'IA intégré à la plateforme (Base44) pour préparer la
              formation. Les fichiers restent privés à mon académie.
            </span>
          </button>
          <button
            onClick={submit}
            disabled={busy}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-gold px-4 py-2.5 text-[12.5px] font-semibold text-forest-950 transition-transform hover:scale-[1.01] disabled:opacity-50"
          >
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ShieldCheck className="h-3.5 w-3.5" />}
            {busy ? "Préparation…" : "Commencer la transformation"}
          </button>
          <p className="mt-2.5 text-[10.5px] leading-relaxed text-mist/40">
            Étape suivante : extraction ou transcription, puis analyse. Rien n'est publié automatiquement.
          </p>
          {quota && (
            <p className="mt-1.5 text-[10.5px] leading-relaxed text-mist/40">
              Quota IA du jour : {quota.used}/{quota.limit} opérations.
            </p>
          )}
        </aside>
      </div>
    </section>
  );
}
import { useState } from "react";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  FolderOpen,
  Upload,
  Search,
  Trash2,
  Eye,
  Video,
  Headphones,
  FileText,
  Image as ImageIcon,
  Presentation,
  PlayCircle,
  Paperclip,
  HardDrive,
  Gift,
  Sparkles,
} from "lucide-react";
import ResourceKnowledgeDialog from "@/components/studio/ResourceKnowledgeDialog";
import {
  listStudioResources,
  saveStudioResource,
  deleteStudioResource,
  getStudioResourceUrl,
} from "@/lib/studio";
import { TInput, TArea, TSelect, Field, Toggle, inputCls } from "@/components/studio/Fields";
import UploadField from "@/components/studio/UploadField";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/studio/ressources")({
  loader: async () => listStudioResources(),
  component: StudioResources,
  head: () => ({ meta: [{ title: "Mes ressources — Studio pédagogique" }] }),
});

const KINDS = [
  { value: "video", label: "Vidéo", icon: Video, accept: "video/*" },
  { value: "audio", label: "Audio", icon: Headphones, accept: "audio/*" },
  { value: "document", label: "Document", icon: FileText, accept: ".pdf,.doc,.docx,.xlsx,.csv" },
  { value: "image", label: "Image", icon: ImageIcon, accept: "image/*" },
  { value: "presentation", label: "Présentation", icon: Presentation, accept: ".ppt,.pptx,.pdf,.key" },
  { value: "replay", label: "Replay", icon: PlayCircle, accept: "video/*" },
  { value: "autre", label: "Autre", icon: Paperclip, accept: "*/*" },
];
const kindMeta = (k) => KINDS.find((x) => x.value === k) ?? KINDS[KINDS.length - 1];

const formatBytes = (bytes = 0) => {
  if (!bytes) return "—";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} Ko`;
  return `${(bytes / 1024 / 1024).toFixed(1)} Mo`;
};

function StudioResources() {
  const { resources, storageBytes } = Route.useLoaderData();
  const router = useRouter();
  const save = useServerFn(saveStudioResource);
  const remove = useServerFn(deleteStudioResource);
  const getUrl = useServerFn(getStudioResourceUrl);

  const [search, setSearch] = useState("");
  const [kindFilter, setKindFilter] = useState("tous");
  const [folderFilter, setFolderFilter] = useState("tous");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    title: "",
    kind: "document",
    folder: "Général",
    description: "",
    file_uri: "",
    external_url: "",
    size_bytes: 0,
    mime_type: "",
    is_bonus_video: false,
    extracted_text: "",
    student_visible: false,
    tags: [],
  });

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));
  const folders = Array.from(new Set(resources.map((r) => r.folder || "Général")));
  const q = search.trim().toLowerCase();
  const visible = resources.filter((r) => {
    if (kindFilter !== "tous" && r.kind !== kindFilter) return false;
    if (folderFilter !== "tous" && (r.folder || "Général") !== folderFilter) return false;
    if (q && !`${r.title} ${r.description ?? ""} ${(r.tags ?? []).join(" ")}`.toLowerCase().includes(q)) return false;
    return true;
  });

  const submit = async () => {
    if (!form.title.trim()) {
      toast.error("Donnez un titre à la ressource");
      return;
    }
    if (!form.file_uri && !form.external_url.trim()) {
      toast.error("Importez un fichier ou indiquez un lien externe");
      return;
    }
    setBusy(true);
    try {
      await save({ data: { patch: form } });
      toast.success("Ressource ajoutée à votre médiathèque");
      setForm({ title: "", kind: "document", folder: form.folder || "Général", description: "", file_uri: "", external_url: "", size_bytes: 0, mime_type: "", is_bonus_video: false, extracted_text: "", student_visible: false, tags: [] });
      await router.invalidate();
    } catch (e) {
      toast.error(e?.message ?? "Enregistrement impossible");
    } finally {
      setBusy(false);
    }
  };

  const open = async (r) => {
    try {
      const res = await getUrl({ data: { id: r.id } });
      if (res.url) window.open(res.url, "_blank", "noopener,noreferrer");
      else toast.error("Aucun fichier disponible");
    } catch (e) {
      toast.error(e?.message ?? "Ouverture impossible");
    }
  };

  const destroy = async (r) => {
    if (!window.confirm(`Supprimer la ressource « ${r.title} » ?`)) return;
    await remove({ data: { id: r.id } });
    toast.success("Ressource supprimée");
    await router.invalidate();
  };

  const toggleBonus = async (r) => {
    try {
      await save({ data: { id: r.id, patch: { is_bonus_video: !r.is_bonus_video } } });
      toast.success(
        r.is_bonus_video ? "Vidéo retirée des vidéos bonus" : "Vidéo ajoutée aux vidéos bonus"
      );
      await router.invalidate();
    } catch (e) {
      toast.error(e?.message ?? "Enregistrement impossible");
    }
  };

  const kind = kindMeta(form.kind);

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-mist/35" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher une ressource…"
              className={cn(inputCls, "!pl-9")}
            />
          </div>
          <select value={kindFilter} onChange={(e) => setKindFilter(e.target.value)} className="rounded-xl border border-white/10 bg-forest-900/70 px-3 py-2.5 text-[12px] text-ivory">
            <option value="tous">Tous les types</option>
            {KINDS.map((k) => (
              <option key={k.value} value={k.value}>{k.label}</option>
            ))}
          </select>
          <select value={folderFilter} onChange={(e) => setFolderFilter(e.target.value)} className="rounded-xl border border-white/10 bg-forest-900/70 px-3 py-2.5 text-[12px] text-ivory">
            <option value="tous">Tous les dossiers</option>
            {folders.map((f) => (
              <option key={f} value={f}>{f}</option>
            ))}
          </select>
        </div>

        <div className="mt-3 flex items-center gap-2 text-[11px] text-mist/40">
          <HardDrive className="h-3.5 w-3.5" />
          Stockage utilisé : <span className="font-data text-gold">{formatBytes(storageBytes)}</span>
          <span className="ml-2">· {resources.length} ressource(s) · contenus privés du coach (non publiés dans la bibliothèque étudiante)</span>
        </div>

        {visible.length === 0 ? (
          <div className="mt-5 rounded-3xl border border-dashed border-white/15 p-10 text-center">
            <FolderOpen className="mx-auto h-6 w-6 text-gold/60" />
            <p className="mt-3 font-display text-lg text-ivory">Médiathèque vide</p>
            <p className="mt-1 text-[12px] text-mist/45">
              Importez vos supports (vidéos, audios, documents, images) pour les réutiliser dans vos formations.
            </p>
          </div>
        ) : (
          <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
            {visible.map((r) => {
              const meta = kindMeta(r.kind);
              const Icon = meta.icon;
              return (
                <div key={r.id} className="rounded-2xl border border-white/10 bg-forest-900/50 p-4">
                  <div className="flex items-start gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gold/10 text-gold">
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-medium text-ivory">{r.title}</p>
                      <p className="text-[10.5px] text-mist/40">
                        {meta.label} · {r.folder || "Général"} · {formatBytes(r.size_bytes)}
                      </p>
                      {r.description && <p className="mt-1 line-clamp-2 text-[11px] text-mist/45">{r.description}</p>}
                    </div>
                  </div>
                  {r.usedIn?.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1">
                      {r.usedIn.map((t) => (
                        <span key={t} className="rounded-full bg-gold/[0.08] px-2 py-0.5 text-[9.5px] text-gold/80">
                          {t}
                        </span>
                      ))}
                    </div>
                  )}
                  {(r.kind === "video" || r.kind === "replay") && (
                    <div className="mt-2.5">
                      <button
                        onClick={() => toggleBonus(r)}
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-[11px] transition-colors",
                          r.is_bonus_video
                            ? "border-gold/50 bg-gold/10 text-gold"
                            : "border-white/10 text-mist/60 hover:text-gold"
                        )}
                      >
                        <Gift className="h-3 w-3" />
                        {r.is_bonus_video ? "Vidéo bonus ✓" : "Marquer comme vidéo bonus"}
                      </button>
                    </div>
                  )}
                  {r.student_visible && (
                    <div className="mt-2.5">
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-0.5 text-[10px] text-emerald-300">
                        <Sparkles className="h-2.5 w-2.5" /> Accessible aux étudiants
                        {r.text_chars ? ` · ${r.text_chars.toLocaleString("fr-FR")} car.` : ""}
                      </span>
                    </div>
                  )}
                  <div className="mt-3 flex items-center gap-1.5">
                    <button onClick={() => open(r)} className="inline-flex items-center gap-1 rounded-full border border-white/10 px-3 py-1.5 text-[11px] text-mist/70 hover:text-gold">
                      <Eye className="h-3 w-3" /> Aperçu
                    </button>
                    <button onClick={() => setEditing(r)} className="inline-flex items-center gap-1 rounded-full border border-gold/30 px-3 py-1.5 text-[11px] text-gold/90 hover:bg-gold/10">
                      <Sparkles className="h-3 w-3" /> Mentor IA
                    </button>
                    <button onClick={() => destroy(r)} className="inline-flex items-center gap-1 rounded-full border border-red-400/20 px-3 py-1.5 text-[11px] text-red-300">
                      <Trash2 className="h-3 w-3" /> Supprimer
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <aside className="rounded-2xl border border-white/10 bg-forest-900/50 p-4">
        <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-mist/45">
          <Upload className="h-3.5 w-3.5 text-gold" /> Importer une ressource
        </p>
        <div className="mt-4 space-y-3">
          <TInput label="Titre" value={form.title} onChange={(v) => set("title", v)} />
          <div className="grid gap-3 sm:grid-cols-2">
            <TSelect
              label="Type"
              value={form.kind}
              onChange={(v) => set("kind", v)}
              options={KINDS.map((k) => ({ value: k.value, label: k.label }))}
            />
            <TInput label="Dossier" value={form.folder} onChange={(v) => set("folder", v)} />
          </div>
          {(form.kind === "video" || form.kind === "replay") && (
            <Toggle
              label="Vidéo bonus"
              hint="Visible par les étudiants inscrits à une formation payante."
              checked={form.is_bonus_video}
              onChange={(v) => set("is_bonus_video", v)}
            />
          )}
          <Field label="Fichier (privé)">
            <UploadField
              kind="private"
              accept={kind.accept}
              label="Importer le fichier"
              value={form.file_uri}
              onChange={(v) => set("file_uri", v)}
              onMeta={(m) => setForm((prev) => ({ ...prev, size_bytes: m.size, mime_type: m.type, title: prev.title || m.name.replace(/\.[^.]+$/, "") }))}
            />
          </Field>
          <TInput
            label="…ou lien externe"
            value={form.external_url}
            onChange={(v) => set("external_url", v)}
            placeholder="https://…"
          />
          <TArea label="Description" rows={2} value={form.description} onChange={(v) => set("description", v)} />
          <TArea
            label="Texte extrait (mentor IA)"
            rows={4}
            value={form.extracted_text}
            onChange={(v) => set("extracted_text", v)}
            hint="Texte ou transcription de la ressource, utilisé par le mentor étudiant."
          />
          <Toggle
            label="Accessible aux étudiants"
            hint="Autorise le mentor étudiant à citer cette ressource."
            checked={form.student_visible}
            onChange={(v) => set("student_visible", v)}
          />
          <button
            onClick={submit}
            disabled={busy}
            className="w-full rounded-full bg-gold px-4 py-2.5 text-[12px] font-semibold text-forest-950 disabled:opacity-50"
          >
            {busy ? "Enregistrement…" : "Ajouter à ma médiathèque"}
          </button>
          <p className="text-[10.5px] leading-relaxed text-mist/40">
            Les fichiers sont stockés de façon privée et lus via des liens signés temporaires.
          </p>
        </div>
      </aside>
      {editing && (
        <ResourceKnowledgeDialog
          key={editing.id}
          resource={editing}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}
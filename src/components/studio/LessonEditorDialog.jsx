import { useState } from "react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { Plus, Trash2, X } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { saveStudioLesson } from "@/lib/studio";
import { TInput, TArea, TSelect, LinesField, Toggle, Field, inputCls } from "@/components/studio/Fields";
import UploadField from "@/components/studio/UploadField";
import { LESSON_TYPE_OPTIONS } from "@/components/studio/lessonTypes";

const Q_TYPES = [
  { value: "qcm", label: "QCM (plusieurs réponses)" },
  { value: "unique", label: "Réponse unique" },
  { value: "vrai_faux", label: "Vrai ou faux" },
  { value: "ouvert", label: "Question ouverte" },
];

const emptyQuestion = () => ({
  id: `q${Date.now()}${Math.floor(Math.random() * 1000)}`,
  type: "unique",
  prompt: "",
  options: ["", ""],
  correct: "",
  explanation: "",
  points: 1,
});

export default function LessonEditorDialog({ courseId, moduleId, lesson, modules, resources = [], onClose, onSaved }) {
  const save = useServerFn(saveStudioLesson);
  const [busy, setBusy] = useState(false);
  const [modId, setModId] = useState(moduleId || modules[0]?.id || "");
  const [f, setF] = useState(() => ({
    title: lesson?.title ?? "",
    description: lesson?.description ?? "",
    lesson_type: lesson?.lesson_type ?? "texte",
    duration_min: lesson?.duration_min ?? 0,
    video_url: lesson?.video_url ?? "",
    embed_url: lesson?.embed_url ?? "",
    audio_url: lesson?.audio_url ?? "",
    file_url: lesson?.file_url ?? "",
    image_url: lesson?.image_url ?? "",
    slide_url: lesson?.slide_url ?? "",
    live_at: lesson?.live_at ?? "",
    content: lesson?.content ?? "",
    instructions: lesson?.instructions ?? "",
    objectives: lesson?.objectives ?? [],
    resources: lesson?.resources ?? [],
    resource_ids: lesson?.resource_ids ?? [],
    is_free_preview: Boolean(lesson?.is_free_preview),
    archived: Boolean(lesson?.archived),
  }));
  const [quiz, setQuiz] = useState(() => ({
    passing_score: lesson?.quiz?.passing_score ?? 70,
    attempts: lesson?.quiz?.attempts ?? 1,
    deadline: lesson?.quiz?.deadline ?? "",
    correction_mode: lesson?.quiz?.correction_mode ?? "auto",
    questions: lesson?.quiz?.questions ?? [],
  }));

  const set = (key, value) => setF((prev) => ({ ...prev, [key]: value }));
  const type = f.lesson_type;
  const isAssessment = ["quiz", "exercice", "etude_cas"].includes(type);

  const toggleResource = (id) =>
    set("resource_ids", f.resource_ids.includes(id) ? f.resource_ids.filter((r) => r !== id) : [...f.resource_ids, id]);

  const patchQuestion = (idx, patch) =>
    setQuiz((prev) => ({
      ...prev,
      questions: prev.questions.map((q, i) => (i === idx ? { ...q, ...patch } : q)),
    }));

  const submit = async () => {
    if (!f.title.trim()) {
      toast.error("Le titre de la leçon est obligatoire");
      return;
    }
    setBusy(true);
    try {
      const patch = { ...f, quiz: isAssessment ? quiz : {} };
      const res = await save({ data: { courseId, id: lesson?.id, moduleId: modId, patch } });
      toast.success(lesson ? "Leçon mise à jour" : "Leçon créée");
      onSaved(res.lesson);
    } catch (e) {
      toast.error(e?.message ?? "Enregistrement impossible");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92vh] max-w-3xl overflow-y-auto border-white/10 bg-forest-900 p-0 text-ivory">
        <DialogHeader className="sticky top-0 z-10 border-b border-white/10 bg-forest-900/95 px-5 py-4 backdrop-blur">
          <div className="flex items-center justify-between">
            <DialogTitle className="font-display text-lg text-ivory">
              {lesson ? "Modifier la leçon" : "Nouvelle leçon"}
            </DialogTitle>
            <button onClick={onClose} className="rounded-full p-1.5 text-mist/50 hover:text-ivory" aria-label="Fermer">
              <X className="h-4 w-4" />
            </button>
          </div>
        </DialogHeader>

        <div className="space-y-4 px-5 py-5">
          <TInput label="Titre de la leçon" value={f.title} onChange={(v) => set("title", v)} />
          <div className="grid gap-4 sm:grid-cols-2">
            <TSelect label="Type de leçon" value={type} onChange={(v) => set("lesson_type", v)} options={LESSON_TYPE_OPTIONS} />
            <TInput
              label="Durée (minutes)"
              type="number"
              min={0}
              value={f.duration_min}
              onChange={(v) => set("duration_min", Number(v) || 0)}
            />
          </div>
          <TInput label="Description" value={f.description} onChange={(v) => set("description", v)} />

          {/* Contenu principal selon le type */}
          <div className="rounded-2xl border border-white/10 bg-forest-950/40 p-4">
            <p className="mb-3 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-gold/70">
              Contenu principal
            </p>

            {type === "video" && (
              <div className="space-y-3">
                <TInput
                  label="Lien de la vidéo"
                  value={f.video_url}
                  onChange={(v) => set("video_url", v)}
                  placeholder="https://…/video.mp4"
                  hint="Formats pris en charge par le lecteur : MP4, WebM. Pour les vidéos volumineuses, privilégiez un lien d'hébergement."
                />
                <UploadField
                  kind="private"
                  accept="video/mp4,video/webm"
                  maxMb={200}
                  label="Importer une vidéo (max 200 Mo)"
                  value={/^https?:\/\//.test(f.video_url) ? "" : f.video_url}
                  onChange={(v) => set("video_url", v)}
                />
              </div>
            )}

            {(type === "youtube" || type === "vimeo") && (
              <TInput
                label={`Lien ${type === "youtube" ? "YouTube" : "Vimeo"}`}
                value={f.embed_url}
                onChange={(v) => set("embed_url", v)}
                placeholder="https://www.youtube.com/watch?v=…"
              />
            )}

            {(type === "audio" || type === "podcast") && (
              <div className="space-y-3">
                <TInput
                  label="Lien de l'audio"
                  value={f.audio_url}
                  onChange={(v) => set("audio_url", v)}
                  placeholder="https://…/audio.mp3"
                  hint="Formats : MP3, M4A, OGG."
                />
                <UploadField
                  kind="private"
                  accept="audio/*"
                  maxMb={100}
                  label="Importer un audio (max 100 Mo)"
                  value={/^https?:\/\//.test(f.audio_url) ? "" : f.audio_url}
                  onChange={(v) => set("audio_url", v)}
                />
              </div>
            )}

            {(type === "pdf" || type === "ressource") && (
              <div className="space-y-3">
                <TInput label="Lien du document" value={f.file_url} onChange={(v) => set("file_url", v)} placeholder="https://…/document.pdf" />
                <UploadField
                  kind="private"
                  accept=".pdf,.doc,.docx,.ppt,.pptx,.xlsx,.csv"
                  maxMb={100}
                  label="Importer un document (max 100 Mo)"
                  value={/^https?:\/\//.test(f.file_url) ? "" : f.file_url}
                  onChange={(v) => set("file_url", v)}
                />
              </div>
            )}

            {type === "presentation" && (
              <div className="space-y-3">
                <TInput label="Lien de la présentation" value={f.slide_url} onChange={(v) => set("slide_url", v)} placeholder="https://…/slides" />
                <UploadField
                  kind="private"
                  accept=".ppt,.pptx,.pdf,.key"
                  maxMb={100}
                  label="Importer une présentation (max 100 Mo)"
                  value={/^https?:\/\//.test(f.slide_url) ? "" : f.slide_url}
                  onChange={(v) => set("slide_url", v)}
                />
              </div>
            )}

            {type === "image" && (
              <div className="space-y-3">
                <TInput label="Lien de l'image" value={f.image_url} onChange={(v) => set("image_url", v)} placeholder="https://…/image.jpg" />
                <UploadField kind="public" accept="image/*" label="Importer une image" value={f.image_url} onChange={(v) => set("image_url", v)} />
              </div>
            )}

            {type === "live" && (
              <TInput
                label="Date et heure de la session"
                type="datetime-local"
                value={f.live_at ? String(f.live_at).slice(0, 16) : ""}
                onChange={(v) => set("live_at", v ? new Date(v).toISOString() : "")}
                hint="Le lien de connexion pourra être ajouté dans la description."
              />
            )}

            {["texte", "exercice", "etude_cas", "quiz"].includes(type) && (
              <TArea
                label={type === "texte" ? "Contenu de la leçon" : "Consignes / énoncé"}
                value={f.content}
                onChange={(v) => set("content", v)}
                rows={6}
              />
            )}
          </div>

          {/* Évaluations */}
          {isAssessment && (
            <div className="rounded-2xl border border-white/10 bg-forest-950/40 p-4">
              <p className="mb-3 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-gold/70">
                Barème et questions
              </p>
              <div className="grid gap-3 sm:grid-cols-3">
                <TInput
                  label="Seuil de réussite (%)"
                  type="number"
                  min={0}
                  max={100}
                  value={quiz.passing_score}
                  onChange={(v) => setQuiz((q) => ({ ...q, passing_score: Number(v) || 0 }))}
                />
                <TInput
                  label="Tentatives autorisées"
                  type="number"
                  min={1}
                  value={quiz.attempts}
                  onChange={(v) => setQuiz((q) => ({ ...q, attempts: Math.max(1, Number(v) || 1) }))}
                />
                <TSelect
                  label="Correction"
                  value={quiz.correction_mode}
                  onChange={(v) => setQuiz((q) => ({ ...q, correction_mode: v }))}
                  options={[
                    { value: "auto", label: "Automatique" },
                    { value: "manuelle", label: "Manuelle" },
                  ]}
                />
              </div>
              <TInput
                label="Délai de remise"
                type="date"
                className="mt-3"
                value={quiz.deadline ? String(quiz.deadline).slice(0, 10) : ""}
                onChange={(v) => setQuiz((q) => ({ ...q, deadline: v }))}
              />

              <div className="mt-4 space-y-3">
                {quiz.questions.map((q, idx) => (
                  <div key={q.id} className="rounded-xl border border-white/10 bg-forest-900/60 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-gold/70">Question {idx + 1}</span>
                      <button
                        onClick={() => setQuiz((prev) => ({ ...prev, questions: prev.questions.filter((_, i) => i !== idx) }))}
                        className="rounded-lg p-1 text-mist/40 hover:text-red-400"
                        title="Supprimer la question"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="mt-2 grid gap-2 sm:grid-cols-[1fr_120px]">
                      <TSelect
                        label="Type"
                        value={q.type}
                        onChange={(v) => patchQuestion(idx, { type: v, correct: v === "qcm" ? [] : v === "vrai_faux" ? "vrai" : "" })}
                        options={Q_TYPES}
                      />
                      <TInput
                        label="Points"
                        type="number"
                        min={1}
                        value={q.points}
                        onChange={(v) => patchQuestion(idx, { points: Number(v) || 1 })}
                      />
                    </div>
                    <TArea
                      label="Énoncé"
                      rows={2}
                      className="mt-2"
                      value={q.prompt}
                      onChange={(v) => patchQuestion(idx, { prompt: v })}
                    />
                    {(q.type === "qcm" || q.type === "unique") && (
                      <div className="mt-2 space-y-1.5">
                        <p className="text-[10.5px] uppercase tracking-[0.14em] text-mist/40">Réponses proposées</p>
                        {(q.options ?? []).map((opt, oi) => {
                          const isCorrect =
                            q.type === "qcm" ? (q.correct ?? []).includes(opt) && opt !== "" : q.correct === opt && opt !== "";
                          return (
                            <div key={oi} className="flex items-center gap-2">
                              <button
                                type="button"
                                title="Marquer comme bonne réponse"
                                onClick={() => {
                                  if (q.type === "qcm") {
                                    const cur = q.correct ?? [];
                                    patchQuestion(idx, { correct: cur.includes(opt) ? cur.filter((c) => c !== opt) : [...cur, opt] });
                                  } else {
                                    patchQuestion(idx, { correct: opt });
                                  }
                                }}
                                className={cn(
                                  "h-4 w-4 shrink-0 rounded-full border transition-colors",
                                  isCorrect ? "border-gold bg-gold" : "border-white/25"
                                )}
                              />
                              <input
                                value={opt}
                                onChange={(e) =>
                                  patchQuestion(idx, {
                                    options: q.options.map((o, i) => (i === oi ? e.target.value : o)),
                                  })
                                }
                                placeholder={`Réponse ${oi + 1}`}
                                className={cn(inputCls, "!py-1.5")}
                              />
                              <button
                                onClick={() => patchQuestion(idx, { options: q.options.filter((_, i) => i !== oi) })}
                                className="p-1 text-mist/35 hover:text-red-400"
                                title="Retirer"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          );
                        })}
                        <button
                          onClick={() => patchQuestion(idx, { options: [...(q.options ?? []), ""] })}
                          className="text-[11px] text-gold/80 hover:text-gold"
                        >
                          + Ajouter une réponse
                        </button>
                      </div>
                    )}
                    {q.type === "vrai_faux" && (
                      <TSelect
                        label="Bonne réponse"
                        className="mt-2"
                        value={q.correct || "vrai"}
                        onChange={(v) => patchQuestion(idx, { correct: v })}
                        options={[
                          { value: "vrai", label: "Vrai" },
                          { value: "faux", label: "Faux" },
                        ]}
                      />
                    )}
                    <TInput
                      label="Explication (affichée après la remise)"
                      className="mt-2"
                      value={q.explanation}
                      onChange={(v) => patchQuestion(idx, { explanation: v })}
                    />
                  </div>
                ))}
                <button
                  onClick={() => setQuiz((prev) => ({ ...prev, questions: [...prev.questions, emptyQuestion()] }))}
                  className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-white/20 px-3.5 py-1.5 text-[11.5px] text-mist/60 hover:border-gold/40 hover:text-gold"
                >
                  <Plus className="h-3.5 w-3.5" /> Ajouter une question
                </button>
              </div>
            </div>
          )}

          <TArea label="Consignes complémentaires" value={f.instructions} onChange={(v) => set("instructions", v)} rows={2} />
          <LinesField label="Objectifs de la leçon" value={f.objectives} onChange={(v) => set("objectives", v)} rows={2} />
          <LinesField
            label="Ressources complémentaires (liens ou libellés)"
            value={f.resources}
            onChange={(v) => set("resources", v)}
            rows={2}
          />

          {resources.length > 0 && (
            <Field label="Ressources de ma médiathèque" hint="Réutilisez vos fichiers sans les dupliquer.">
              <div className="grid max-h-40 gap-1.5 overflow-y-auto rounded-xl border border-white/10 bg-forest-950/40 p-2 sm:grid-cols-2">
                {resources.map((r) => (
                  <label key={r.id} className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-[11.5px] text-mist/70 hover:bg-white/5">
                    <input
                      type="checkbox"
                      checked={f.resource_ids.includes(r.id)}
                      onChange={() => toggleResource(r.id)}
                      className="accent-gold"
                    />
                    <span className="truncate">{r.title}</span>
                  </label>
                ))}
              </div>
            </Field>
          )}

          {modules.length > 1 && (
            <TSelect
              label="Module"
              value={modId}
              onChange={setModId}
              options={modules.map((m) => ({ value: m.id, label: m.title }))}
            />
          )}

          <div className="grid gap-2 sm:grid-cols-2">
            <Toggle
              label="Leçon de découverte gratuite"
              hint="Visible avant inscription."
              checked={f.is_free_preview}
              onChange={(v) => set("is_free_preview", v)}
            />
            <Toggle label="Archiver la leçon" checked={f.archived} onChange={(v) => set("archived", v)} />
          </div>
        </div>

        <div className="sticky bottom-0 flex items-center justify-end gap-2 border-t border-white/10 bg-forest-900/95 px-5 py-3 backdrop-blur">
          <button onClick={onClose} className="rounded-full border border-white/15 px-4 py-2 text-[12px] text-mist/70">
            Annuler
          </button>
          <button
            onClick={submit}
            disabled={busy}
            className="rounded-full bg-gold px-5 py-2 text-[12px] font-semibold text-forest-950 disabled:opacity-50"
          >
            {busy ? "Enregistrement…" : lesson ? "Enregistrer" : "Créer la leçon"}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
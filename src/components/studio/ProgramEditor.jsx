import { useEffect, useState } from "react";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import {
  Plus,
  GripVertical,
  Pencil,
  Trash2,
  Copy,
  ChevronUp,
  ChevronDown,
  Star,
  Archive,
  ArchiveRestore,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  saveStudioModule,
  deleteStudioModule,
  reorderStudioModules,
  reorderStudioLessons,
  duplicateStudioLesson,
  deleteStudioLesson,
  saveStudioLesson,
} from "@/lib/studio";
import LessonEditorDialog from "@/components/studio/LessonEditorDialog";
import { inputCls } from "@/components/studio/Fields";
import { LESSON_TYPE_META } from "@/components/studio/lessonTypes";

const byPosition = (a, b) => (a.position ?? 0) - (b.position ?? 0);

export default function ProgramEditor({
  courseId,
  modules: initialModules,
  lessons: initialLessons,
  resources = [],
  onCountsChange,
}) {
  const [mods, setMods] = useState(() => [...initialModules].sort(byPosition));
  const [lessons, setLessons] = useState(() => [...initialLessons].sort(byPosition));
  const [newModule, setNewModule] = useState("");
  const [editingModule, setEditingModule] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [dialog, setDialog] = useState(null);
  const [busy, setBusy] = useState(false);

  const callSaveModule = useServerFn(saveStudioModule);
  const callDeleteModule = useServerFn(deleteStudioModule);
  const callReorderModules = useServerFn(reorderStudioModules);
  const callReorderLessons = useServerFn(reorderStudioLessons);
  const callDuplicateLesson = useServerFn(duplicateStudioLesson);
  const callDeleteLesson = useServerFn(deleteStudioLesson);
  const callSaveLesson = useServerFn(saveStudioLesson);

  useEffect(() => {
    onCountsChange?.({
      modules: mods.filter((m) => !m.archived).length,
      lessons: lessons.filter((l) => !l.archived).length,
    });
  }, [mods, lessons]);

  const sortedMods = [...mods].sort(byPosition);
  const lessonsOf = (moduleId, list = lessons) =>
    list.filter((l) => l.module_id === moduleId).sort(byPosition);

  // Positions globales (ordre module → leçon) pour conserver l'ordre réel en base.
  const normalize = (nextMods, nextLessons) => {
    const ordered = [...nextMods]
      .sort(byPosition)
      .flatMap((m) => lessonsOf(m.id, nextLessons));
    const map = new Map(ordered.map((l, i) => [l.id, i + 1]));
    return nextLessons.map((l) => ({ ...l, position: map.get(l.id) ?? l.position ?? 0 }));
  };

  const persistLessons = async (nextMods, nextLessons) => {
    const normalized = normalize(nextMods, nextLessons);
    setLessons(normalized);
    const items = normalized
      .filter((l) => l.id)
      .map((l) => ({ id: l.id, module_id: l.module_id, position: l.position }));
    if (items.length) await callReorderLessons({ data: { courseId, items } });
  };

  const addModule = async () => {
    const title = newModule.trim();
    if (!title) return;
    setBusy(true);
    try {
      const res = await callSaveModule({ data: { courseId, title } });
      setMods((prev) => [...prev, res.module]);
      setNewModule("");
    } catch (e) {
      toast.error(e?.message ?? "Ajout impossible");
    } finally {
      setBusy(false);
    }
  };

  const renameModule = async (module) => {
    const title = editTitle.trim();
    if (!title || title === module.title) {
      setEditingModule(null);
      return;
    }
    const res = await callSaveModule({ data: { courseId, id: module.id, title } });
    setMods((prev) => prev.map((m) => (m.id === module.id ? res.module : m)));
    setEditingModule(null);
  };

  const toggleModuleArchive = async (module) => {
    const res = await callSaveModule({
      data: { courseId, id: module.id, title: module.title, archived: !module.archived },
    });
    setMods((prev) => prev.map((m) => (m.id === module.id ? res.module : m)));
  };

  const removeModule = async (module) => {
    if (!window.confirm(`Supprimer le module « ${module.title} » et ses leçons ?`)) return;
    await callDeleteModule({ data: { courseId, moduleId: module.id } });
    setMods((prev) => prev.filter((m) => m.id !== module.id));
    setLessons((prev) => prev.filter((l) => l.module_id !== module.id));
    toast.success("Module supprimé");
  };

  const moveModule = async (module, delta) => {
    const list = [...sortedMods];
    const i = list.findIndex((m) => m.id === module.id);
    const j = i + delta;
    if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    const next = list.map((m, idx) => ({ ...m, position: idx + 1 }));
    setMods(next);
    await callReorderModules({ data: { courseId, ids: next.map((m) => m.id) } });
    await persistLessons(next, lessons);
  };

  const moveLesson = async (lesson, delta) => {
    const list = lessonsOf(lesson.module_id);
    const i = list.findIndex((l) => l.id === lesson.id);
    const j = i + delta;
    if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    const reordered = [...lessons.filter((l) => l.module_id !== lesson.module_id), ...list.map((l, idx) => ({ ...l, position: idx + 1 }))];
    await persistLessons(mods, reordered);
  };

  const changeLessonModule = async (lesson, moduleId) => {
    if (!moduleId || moduleId === lesson.module_id) return;
    const next = lessons.map((l) => (l.id === lesson.id ? { ...l, module_id: moduleId } : l));
    await persistLessons(mods, next);
    toast.success("Leçon déplacée");
  };

  const toggleLessonFlag = async (lesson, field) => {
    const res = await callSaveLesson({
      data: { courseId, id: lesson.id, patch: { [field]: !lesson[field] } },
    });
    setLessons((prev) => prev.map((l) => (l.id === lesson.id ? res.lesson : l)));
  };

  const duplicateLesson = async (lesson) => {
    const res = await callDuplicateLesson({ data: { courseId, lessonId: lesson.id } });
    setLessons((prev) => [...prev, res.lesson]);
    toast.success("Leçon dupliquée");
  };

  const removeLesson = async (lesson) => {
    if (!window.confirm(`Supprimer la leçon « ${lesson.title} » ?`)) return;
    await callDeleteLesson({ data: { courseId, lessonId: lesson.id } });
    setLessons((prev) => prev.filter((l) => l.id !== lesson.id));
    toast.success("Leçon supprimée");
  };

  const onDragEnd = async (result) => {
    const { destination, source, type, draggableId } = result;
    if (!destination) return;
    if (destination.droppableId === source.droppableId && destination.index === source.index) return;

    if (type === "MODULE") {
      const list = [...sortedMods];
      const [moved] = list.splice(source.index, 1);
      list.splice(destination.index, 0, moved);
      const next = list.map((m, idx) => ({ ...m, position: idx + 1 }));
      setMods(next);
      await callReorderModules({ data: { courseId, ids: next.map((m) => m.id) } });
      await persistLessons(next, lessons);
      return;
    }

    if (type === "LESSON") {
      const lessonId = draggableId.replace("lesson:", "");
      const from = source.droppableId;
      const to = destination.droppableId;
      if (from === to) {
        const list = lessonsOf(from);
        const [removed] = list.splice(source.index, 1);
        if (!removed) return;
        list.splice(destination.index, 0, removed);
        const next = [
          ...lessons.filter((l) => l.module_id !== from),
          ...list.map((l, idx) => ({ ...l, module_id: from, position: idx + 1 })),
        ];
        await persistLessons(mods, next);
        return;
      }
      const sourceList = lessonsOf(from);
      const [removed] = sourceList.splice(source.index, 1);
      if (!removed) return;
      const destList = lessonsOf(to);
      destList.splice(destination.index, 0, { ...removed, module_id: to });
      const next = [
        ...lessons.filter((l) => l.module_id !== from && l.module_id !== to),
        ...sourceList.map((l, idx) => ({ ...l, module_id: from, position: idx + 1 })),
        ...destList.map((l, idx) => ({ ...l, module_id: to, position: idx + 1 })),
      ];
      await persistLessons(mods, next);
    }
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-[12px] text-mist/45">
          {sortedMods.length} module(s) · {lessons.filter((l) => !l.archived).length} leçon(s)
          <span className="ml-2 hidden text-mist/30 sm:inline">Glissez-déposez pour réorganiser.</span>
        </p>
      </div>

      <DragDropContext onDragEnd={onDragEnd}>
        <Droppable droppableId="modules" type="MODULE">
          {(provided) => (
            <div ref={provided.innerRef} {...provided.droppableProps} className="space-y-3">
              {sortedMods.map((module, mi) => (
                <Draggable key={module.id} draggableId={`module:${module.id}`} index={mi} isDragDisabled={module.archived}>
                  {(p) => (
                    <div
                      ref={p.innerRef}
                      {...p.draggableProps}
                      className={cn(
                        "rounded-2xl border border-white/10 bg-forest-900/50 p-3 sm:p-4",
                        module.archived && "opacity-60"
                      )}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          {...p.dragHandleProps}
                          className="hidden cursor-grab text-mist/30 hover:text-gold sm:block"
                          title="Réorganiser"
                        >
                          <GripVertical className="h-4 w-4" />
                        </span>
                        <span className="font-data text-[11px] font-semibold text-gold/60">
                          {String(mi + 1).padStart(2, "0")}
                        </span>
                        {editingModule === module.id ? (
                          <div className="flex flex-1 items-center gap-2">
                            <input
                              value={editTitle}
                              onChange={(e) => setEditTitle(e.target.value)}
                              onKeyDown={(e) => e.key === "Enter" && renameModule(module)}
                              className={cn(inputCls, "!py-1.5")}
                              autoFocus
                            />
                            <button onClick={() => renameModule(module)} className="rounded-full bg-gold px-3 py-1 text-[11px] font-semibold text-forest-950">
                              OK
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => {
                              setEditingModule(module.id);
                              setEditTitle(module.title);
                            }}
                            className="flex-1 truncate text-left text-[13.5px] font-semibold text-ivory"
                            title="Renommer"
                          >
                            {module.title}
                            {module.archived && <span className="ml-2 text-[10px] font-normal text-mist/40">(archivé)</span>}
                          </button>
                        )}
                        <div className="flex shrink-0 items-center gap-0.5">
                          <IconBtn label="Monter" onClick={() => moveModule(module, -1)} disabled={mi === 0} icon={ChevronUp} />
                          <IconBtn label="Descendre" onClick={() => moveModule(module, 1)} disabled={mi === sortedMods.length - 1} icon={ChevronDown} />
                          <IconBtn label="Renommer" onClick={() => { setEditingModule(module.id); setEditTitle(module.title); }} icon={Pencil} />
                          <IconBtn
                            label={module.archived ? "Restaurer" : "Archiver"}
                            onClick={() => toggleModuleArchive(module)}
                            icon={module.archived ? ArchiveRestore : Archive}
                          />
                          <IconBtn label="Supprimer" onClick={() => removeModule(module)} icon={Trash2} danger />
                        </div>
                      </div>

                      <Droppable droppableId={module.id} type="LESSON">
                        {(dp) => (
                          <div ref={dp.innerRef} {...dp.droppableProps} className="mt-3 space-y-1.5">
                            {lessonsOf(module.id).map((lesson, li) => {
                              const meta = LESSON_TYPE_META[lesson.lesson_type] ?? LESSON_TYPE_META.texte;
                              const TypeIcon = meta.icon;
                              return (
                                <Draggable
                                  key={lesson.id}
                                  draggableId={`lesson:${lesson.id}`}
                                  index={li}
                                  isDragDisabled={Boolean(lesson.archived)}
                                >
                                  {(lp) => (
                                    <div
                                      ref={lp.innerRef}
                                      {...lp.draggableProps}
                                      className={cn(
                                        "rounded-xl border border-white/[0.07] bg-forest-950/50 px-2.5 py-2",
                                        lesson.archived && "opacity-50"
                                      )}
                                    >
                                      <div className="flex items-center gap-2">
                                        <span {...lp.dragHandleProps} className="hidden cursor-grab text-mist/25 hover:text-gold sm:block">
                                          <GripVertical className="h-3.5 w-3.5" />
                                        </span>
                                        <TypeIcon className="h-3.5 w-3.5 shrink-0 text-gold/70" />
                                        <button
                                          onClick={() => setDialog({ moduleId: module.id, lesson })}
                                          className="min-w-0 flex-1 truncate text-left text-[12.5px] text-ivory/90 hover:text-gold"
                                        >
                                          <span className="mr-1.5 font-data text-[10px] text-mist/35">
                                            {String(li + 1).padStart(2, "0")}
                                          </span>
                                          {lesson.title}
                                        </button>
                                        {lesson.is_free_preview && (
                                          <span title="Leçon de découverte gratuite" className="shrink-0 text-gold">
                                            <Star className="h-3 w-3 fill-current" />
                                          </span>
                                        )}
                                        <span className="hidden shrink-0 font-data text-[10px] text-mist/35 sm:inline">
                                          {meta.label}
                                          {lesson.duration_min ? ` · ${lesson.duration_min}′` : ""}
                                        </span>
                                      </div>
                                      <div className="mt-1.5 flex flex-wrap items-center gap-1 sm:pl-6">
                                        <IconBtn label="Modifier" onClick={() => setDialog({ moduleId: module.id, lesson })} icon={Pencil} />
                                        <IconBtn label="Monter" onClick={() => moveLesson(lesson, -1)} disabled={li === 0} icon={ChevronUp} />
                                        <IconBtn
                                          label="Descendre"
                                          onClick={() => moveLesson(lesson, 1)}
                                          disabled={li === lessonsOf(module.id).length - 1}
                                          icon={ChevronDown}
                                        />
                                        <IconBtn label="Dupliquer" onClick={() => duplicateLesson(lesson)} icon={Copy} />
                                        <IconBtn
                                          label={lesson.is_free_preview ? "Retirer la découverte gratuite" : "Leçon de découverte gratuite"}
                                          onClick={() => toggleLessonFlag(lesson, "is_free_preview")}
                                          icon={Star}
                                          active={lesson.is_free_preview}
                                        />
                                        <IconBtn
                                          label={lesson.archived ? "Restaurer" : "Archiver"}
                                          onClick={() => toggleLessonFlag(lesson, "archived")}
                                          icon={lesson.archived ? ArchiveRestore : Archive}
                                        />
                                        <IconBtn label="Supprimer" onClick={() => removeLesson(lesson)} icon={Trash2} danger />
                                        {sortedMods.length > 1 && (
                                          <select
                                            value={lesson.module_id}
                                            onChange={(e) => changeLessonModule(lesson, e.target.value)}
                                            className="ml-auto max-w-[150px] rounded-lg border border-white/10 bg-forest-900 px-2 py-1 text-[10.5px] text-mist/60"
                                            title="Déplacer vers un autre module"
                                          >
                                            {sortedMods.map((m) => (
                                              <option key={m.id} value={m.id} className="bg-forest-900">
                                                → {m.title}
                                              </option>
                                            ))}
                                          </select>
                                        )}
                                      </div>
                                    </div>
                                  )}
                                </Draggable>
                              );
                            })}
                            {dp.placeholder}
                          </div>
                        )}
                      </Droppable>

                      <button
                        onClick={() => setDialog({ moduleId: module.id })}
                        disabled={module.archived}
                        className="mt-2.5 inline-flex items-center gap-1.5 rounded-full border border-dashed border-white/15 px-3 py-1.5 text-[11.5px] text-mist/55 transition-colors hover:border-gold/40 hover:text-gold disabled:opacity-40"
                      >
                        <Plus className="h-3.5 w-3.5" /> Ajouter une leçon
                      </button>
                    </div>
                  )}
                </Draggable>
              ))}
              {provided.placeholder}
            </div>
          )}
        </Droppable>
      </DragDropContext>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <input
          value={newModule}
          onChange={(e) => setNewModule(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && addModule()}
          placeholder="Titre du nouveau module (ex. Se connaître)"
          className={cn(inputCls, "max-w-md flex-1")}
        />
        <button
          onClick={addModule}
          disabled={busy || !newModule.trim()}
          className="inline-flex items-center gap-1.5 rounded-full bg-gold px-4 py-2.5 text-[12px] font-semibold text-forest-950 disabled:opacity-40"
        >
          <Plus className="h-3.5 w-3.5" /> Ajouter un module
        </button>
      </div>

      {dialog && (
        <LessonEditorDialog
          courseId={courseId}
          moduleId={dialog.moduleId}
          lesson={dialog.lesson ?? null}
          modules={sortedMods}
          resources={resources}
          onClose={() => setDialog(null)}
          onSaved={(saved) => {
            setLessons((prev) => {
              const exists = prev.some((l) => l.id === saved.id);
              return exists ? prev.map((l) => (l.id === saved.id ? saved : l)) : [...prev, saved];
            });
            setDialog(null);
          }}
        />
      )}
    </div>
  );
}

function IconBtn({ label, onClick, icon: Icon, disabled, danger, active }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "rounded-lg p-1.5 text-mist/45 transition-colors hover:bg-white/5 hover:text-gold disabled:opacity-25",
        danger && "hover:text-red-400",
        active && "text-gold"
      )}
    >
      <Icon className="h-3.5 w-3.5" />
    </button>
  );
}
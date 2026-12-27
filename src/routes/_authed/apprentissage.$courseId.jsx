import { useEffect, useState } from "react";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Heart,
  Loader2,
  Lock,
  Play,
  Sparkles,
  StickyNote,
  FileText,
} from "lucide-react";
import { enrollCourse, getCoursePlayer, getLessonFileUrl, saveLessonProgress } from "@/lib/studentSpace";
import LessonMedia from "@/components/student/LessonMedia";
import AssessmentPanel from "@/components/student/AssessmentPanel";
import { effectiveCoursePrice, fcfa } from "@/lib/format";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/apprentissage/$courseId")({
  validateSearch: (search) => ({
    lesson: typeof search.lesson === "string" && search.lesson ? search.lesson : undefined,
  }),
  loader: async ({ params }) => getCoursePlayer({ data: { courseId: params.courseId } }),
  component: PlayerPage,
  head: () => ({ meta: [{ title: "Lecteur de cours — Simon Academy 360°" }] }),
});

function PlayerPage() {
  const { course, modules, lessons, enrollment, progress, locked } = Route.useLoaderData();
  const { lesson: lessonParam } = Route.useSearch();
  const router = useRouter();
  const save = useServerFn(saveLessonProgress);
  const enroll = useServerFn(enrollCourse);
  const [enrolling, setEnrolling] = useState(false);
  const [currentId, setCurrentId] = useState(
    lessons.some((l) => l.id === lessonParam)
      ? lessonParam
      : enrollment?.last_lesson_id || lessons[0]?.id || null
  );
  const [notes, setNotes] = useState("");
  const [favorite, setFavorite] = useState(false);
  const [doneIds, setDoneIds] = useState(
    progress.filter((p) => p.completed).map((p) => p.lesson_id)
  );
  const [percent, setPercent] = useState(enrollment?.progress_percent ?? 0);
  const [savedNote, setSavedNote] = useState(false);
  const [media, setMedia] = useState({});
  const loadFile = useServerFn(getLessonFileUrl);

  const index = lessons.findIndex((l) => l.id === currentId);
  const lesson = lessons[index] ?? lessons[0] ?? null;

  useEffect(() => {
    if (!lesson) return;
    const record = progress.find((p) => p.lesson_id === lesson.id);
    setNotes(record?.notes ?? "");
    setFavorite(record?.favorite ?? false);
    setSavedNote(false);
  }, [currentId]);

  useEffect(() => {
    if (!lesson || locked) return undefined;
    const needs = ["video_url", "audio_url", "file_url", "slide_url"].some((k) => lesson[k]);
    if (!needs) {
      setMedia({});
      return undefined;
    }
    let alive = true;
    loadFile({ data: { courseId: course.id, lessonId: lesson.id } })
      .then((res) => alive && setMedia(res))
      .catch(() => alive && setMedia({}));
    return () => {
      alive = false;
    };
  }, [lesson?.id, locked]);

  const go = (delta) => {
    const next = lessons[index + delta];
    if (next) setCurrentId(next.id);
  };

  const markDone = async () => {
    if (!lesson) return;
    const isDone = doneIds.includes(lesson.id);
    const nextDone = isDone ? doneIds.filter((id) => id !== lesson.id) : [...doneIds, lesson.id];
    setDoneIds(nextDone);
    const res = await save({ data: { courseId: course.id, lessonId: lesson.id, completed: !isDone } });
    setPercent(res.percent);
  };

  const persistNotes = async () => {
    if (!lesson) return;
    await save({ data: { courseId: course.id, lessonId: lesson.id, notes } });
    setSavedNote(true);
  };

  const toggleFav = async () => {
    if (!lesson) return;
    const next = !favorite;
    setFavorite(next);
    await save({ data: { courseId: course.id, lessonId: lesson.id, favorite: next } });
  };

  if (locked) {
    const paid = course.is_free !== true;
    return (
      <div className="mx-auto max-w-2xl px-5 py-24 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-gold/30 text-gold">
          <Lock className="h-5 w-5" />
        </span>
        <h1 className="mt-5 font-display text-2xl text-ivory">{course.title}</h1>
        <p className="mt-2 text-[13px] leading-relaxed text-mist/55">
          {paid
            ? "Le contenu complet de cette formation est réservé aux étudiants inscrits après paiement. Réglez votre accès pour débloquer les leçons, les quiz et le suivi de progression."
            : "Le contenu complet de cette formation est réservé aux étudiants inscrits. Inscrivez-vous pour accéder aux leçons, aux ressources et au suivi de progression."}
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {paid ? (
            <Link
              to="/formations/$courseId/paiement"
              params={{ courseId: course.id }}
              className="inline-flex items-center gap-2 rounded-full bg-gold px-6 py-3 text-[13px] font-semibold text-forest-950"
            >
              Acheter cette formation — {fcfa(effectiveCoursePrice(course))}
            </Link>
          ) : (
            <button
              onClick={async () => {
                setEnrolling(true);
                try {
                  await enroll({ data: { courseId: course.id } });
                  await router.invalidate();
                } finally {
                  setEnrolling(false);
                }
              }}
              disabled={enrolling}
              className="inline-flex items-center gap-2 rounded-full bg-gold px-6 py-3 text-[13px] font-semibold text-forest-950 disabled:opacity-60"
            >
              {enrolling && <Loader2 className="h-4 w-4 animate-spin" />}
              S'inscrire à cette formation
            </button>
          )}
          <Link
            to="/formations/$courseId"
            params={{ courseId: course.slug || course.id }}
            className="rounded-full border border-white/20 px-5 py-3 text-[12.5px] text-ivory"
          >
            Voir la présentation
          </Link>
        </div>
      </div>
    );
  }

  if (!lesson) {
    return (
      <div className="mx-auto max-w-2xl px-5 py-24 text-center">
        <p className="font-display text-2xl text-ivory">Contenu en préparation</p>
        <Link to="/mes-formations" className="mt-5 inline-block text-[12.5px] font-semibold text-gold">
          Retour à mes formations
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1240px] px-4 pt-6 sm:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link to="/mes-formations" className="flex items-center gap-1.5 text-[11.5px] text-mist/45 hover:text-ivory">
            <ArrowLeft className="h-3.5 w-3.5" /> Mes formations
          </Link>
          <h1 className="mt-1.5 font-display text-xl text-ivory">{course.title}</h1>
        </div>
        <div className="flex items-center gap-3">
          <div className="w-32">
            <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full bg-gold transition-all" style={{ width: `${percent}%` }} />
            </div>
          </div>
          <span className="font-data text-[12px] font-semibold text-gold">{percent} %</span>
        </div>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[1fr_320px]">
        <div>
          <LessonMedia lesson={lesson} media={media} />

          <div className="mt-4 rounded-2xl border border-white/10 bg-forest-900/50 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[10px] uppercase tracking-[0.16em] text-gold/60">
                  Leçon {index + 1} sur {lessons.length}
                </p>
                <h2 className="mt-1 font-display text-lg text-ivory">{lesson.title}</h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={toggleFav}
                  className={cn(
                    "flex h-9 w-9 items-center justify-center rounded-full border transition-colors",
                    favorite ? "border-gold bg-gold/15 text-gold" : "border-white/15 text-mist/50"
                  )}
                  aria-label="Favori"
                >
                  <Heart className={cn("h-4 w-4", favorite && "fill-current")} />
                </button>
                <button
                  onClick={markDone}
                  className={cn(
                    "flex items-center gap-1.5 rounded-full px-4 py-2 text-[12px] font-semibold transition-colors",
                    doneIds.includes(lesson.id)
                      ? "bg-emerald-500/15 text-emerald-300"
                      : "bg-gold text-forest-950"
                  )}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {doneIds.includes(lesson.id) ? "Terminée" : "Marquer comme terminée"}
                </button>
              </div>
            </div>

            <p className="mt-4 whitespace-pre-wrap text-[13px] leading-[1.8] text-mist/70">
              {lesson.content ||
                "Dans cette leçon, vous travaillez un point précis de la méthode : comprendre le principe, l'appliquer à votre situation, puis vérifier le résultat. Prenez des notes et posez vos questions au mentor IA."}
            </p>

            {lesson.instructions && (
              <div className="mt-4 rounded-xl border border-gold/20 bg-gold/[0.05] px-3.5 py-3">
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-gold/70">Consignes</p>
                <p className="mt-1 whitespace-pre-wrap text-[12.5px] leading-relaxed text-mist/70">{lesson.instructions}</p>
              </div>
            )}

            {lesson.objectives?.length > 0 && (
              <ul className="mt-4 space-y-1 text-[12px] text-mist/60">
                {lesson.objectives.map((o) => (
                  <li key={o} className="flex gap-2"><span className="text-gold">•</span>{o}</li>
                ))}
              </ul>
            )}

            {lesson.resources?.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {lesson.resources.map((r) => (
                  <span key={r} className="flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 text-[11px] text-mist/60">
                    <FileText className="h-3 w-3 text-gold/70" /> {r}
                  </span>
                ))}
              </div>
            )}

            {["quiz", "exercice", "etude_cas"].includes(lesson.lesson_type) && (
              <AssessmentPanel
                key={lesson.id}
                courseId={course.id}
                lessonId={lesson.id}
                onCompleted={(lid, pct) => {
                  setDoneIds((prev) => (prev.includes(lid) ? prev : [...prev, lid]));
                  if (typeof pct === "number") setPercent(pct);
                }}
              />
            )}

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => go(-1)}
                  disabled={index <= 0}
                  className="flex items-center gap-1.5 rounded-full border border-white/15 px-4 py-2 text-[12px] text-mist/70 disabled:opacity-30"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Précédent
                </button>
                <button
                  onClick={() => go(1)}
                  disabled={index >= lessons.length - 1}
                  className="flex items-center gap-1.5 rounded-full border border-white/15 px-4 py-2 text-[12px] text-mist/70 disabled:opacity-30"
                >
                  Suivant <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
              <Link
                to="/mentor"
                search={{ lesson: lesson.id, course: course.id }}
                className="flex items-center gap-1.5 rounded-full border border-gold/40 px-4 py-2 text-[12px] font-semibold text-gold"
              >
                <Sparkles className="h-3.5 w-3.5" /> Expliquer avec mon mentor IA
              </Link>
            </div>
          </div>

          <div className="mt-4 rounded-2xl border border-white/10 bg-forest-900/50 p-5">
            <p className="flex items-center gap-2 text-[12px] font-semibold text-ivory">
              <StickyNote className="h-4 w-4 text-gold" /> Mes notes
            </p>
            <textarea
              value={notes}
              onChange={(e) => {
                setNotes(e.target.value);
                setSavedNote(false);
              }}
              rows={3}
              placeholder="Notez ce que vous retenez de cette leçon…"
              className="mt-2.5 w-full resize-none rounded-xl border border-white/15 bg-forest-950/60 p-3.5 text-[12.5px] text-ivory placeholder:text-mist/30 focus:border-gold/50 focus:outline-none"
            />
            <div className="mt-2 flex items-center gap-3">
              <button onClick={persistNotes} className="rounded-full bg-white/10 px-4 py-1.5 text-[11.5px] text-ivory">
                Enregistrer
              </button>
              {savedNote && <span className="flex items-center gap-1 text-[11px] text-emerald-300"><Check className="h-3 w-3" /> Notes enregistrées</span>}
            </div>
          </div>
        </div>

        <aside className="rounded-2xl border border-white/10 bg-forest-900/50 p-4">
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-mist/45">Chapitres</p>
          <div className="mt-3 space-y-3">
            {modules.map((m, mi) => (
              <div key={m.id}>
                <p className="text-[11px] font-semibold text-ivory">
                  <span className="mr-1.5 font-data text-gold/60">0{mi + 1}</span>
                  {m.title}
                </p>
                <div className="mt-1.5 space-y-0.5">
                  {lessons.filter((l) => l.module_id === m.id).map((l) => {
                    const active = l.id === currentId;
                    const done = doneIds.includes(l.id);
                    return (
                      <button
                        key={l.id}
                        onClick={() => setCurrentId(l.id)}
                        className={cn(
                          "flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[11.5px] transition-colors",
                          active ? "bg-gold/15 text-gold" : "text-mist/55 hover:bg-white/5"
                        )}
                      >
                        <span className={cn("flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border", done ? "border-emerald-400 bg-emerald-400/20" : "border-white/20")}>
                          {done && <Check className="h-2.5 w-2.5 text-emerald-300" />}
                        </span>
                        <span className="flex-1 truncate">{l.title}</span>
                        <span className="shrink-0 text-[9.5px] text-mist/30">{l.duration_min}′</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
            {!lessons.length && <p className="text-[11.5px] text-mist/35">Chapitres à venir.</p>}
          </div>
        </aside>
      </div>
    </div>
  );
}
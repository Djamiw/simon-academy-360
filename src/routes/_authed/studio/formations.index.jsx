import { useState } from "react";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  PlusCircle,
  BookOpen,
  Pencil,
  Settings2,
  Eye,
  Copy,
  Send,
  Archive,
  Undo2,
  Users,
} from "lucide-react";
import { listStudioCourses, duplicateStudioCourse, setStudioCourseStatus } from "@/lib/studio";
import { Image } from "@/components/ui/image";
import { cn } from "@/lib/utils";
import { fcfa } from "@/lib/format";

export const Route = createFileRoute("/_authed/studio/formations/")({
  loader: async () => listStudioCourses(),
  component: StudioCourses,
  head: () => ({ meta: [{ title: "Mes formations — Studio pédagogique" }] }),
});

const FILTERS = [
  { value: "toutes", label: "Toutes" },
  { value: "publiée", label: "Publiées" },
  { value: "brouillon", label: "Brouillons" },
  { value: "archivée", label: "Archivées" },
];

const BADGE = {
  brouillon: "bg-white/10 text-mist/70",
  publiée: "bg-emerald-400/15 text-emerald-300",
  archivée: "bg-red-400/10 text-red-300",
};

function StudioCourses() {
  const { courses } = Route.useLoaderData();
  const router = useRouter();
  const duplicate = useServerFn(duplicateStudioCourse);
  const setStatus = useServerFn(setStudioCourseStatus);
  const [filter, setFilter] = useState("toutes");
  const [busyId, setBusyId] = useState(null);

  const statusOf = (c) => (c.published ? "publiée" : c.status ?? "brouillon");
  const visible = courses.filter((c) => filter === "toutes" || statusOf(c) === filter);

  const run = async (id, fn, okMessage) => {
    setBusyId(id);
    try {
      const res = await fn();
      if (res?.published === false && res?.missing?.length) {
        toast.error(`À compléter avant publication : ${res.missing.join(", ")}`);
      } else {
        toast.success(okMessage);
      }
      await router.invalidate();
    } catch (e) {
      toast.error(e?.message ?? "Action impossible");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              onClick={() => setFilter(f.value)}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-[11.5px] font-medium transition-colors",
                filter === f.value ? "bg-gold/15 text-gold" : "text-mist/50 hover:text-ivory"
              )}
            >
              {f.label}
              <span className="ml-1.5 text-[10px] opacity-60">
                {f.value === "toutes" ? courses.length : courses.filter((c) => statusOf(c) === f.value).length}
              </span>
            </button>
          ))}
        </div>
        <Link
          to="/studio/formations/nouvelle"
          preload={false}
          className="inline-flex items-center gap-1.5 rounded-full bg-gold px-4 py-2 text-[12px] font-semibold text-forest-950"
        >
          <PlusCircle className="h-3.5 w-3.5" /> Créer une formation
        </Link>
      </div>

      {visible.length === 0 ? (
        <div className="mt-8 rounded-3xl border border-dashed border-white/15 p-12 text-center">
          <BookOpen className="mx-auto h-6 w-6 text-gold/60" />
          <p className="mt-4 font-display text-lg text-ivory">Aucune formation dans cette vue</p>
          <p className="mt-2 text-[12.5px] text-mist/45">Lancez votre prochaine création avec l'assistant guidé.</p>
        </div>
      ) : (
        <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visible.map((c) => {
            const status = statusOf(c);
            return (
              <article
                key={c.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-forest-900/50 transition-colors hover:border-gold/30"
              >
                <Link
                  to="/studio/formations/$courseId"
                  params={{ courseId: c.id }}
                  preload={false}
                  className="relative block h-36 overflow-hidden"
                >
                  {c.cover_url ? (
                    <Image src={c.cover_url} alt={c.title} className="h-full w-full transition-transform duration-700 group-hover:scale-105" />
                  ) : (
                    <span className="flex h-full items-center justify-center bg-forest-950 text-[11px] text-mist/30">
                      Sans couverture
                    </span>
                  )}
                  <span className="absolute inset-0 bg-gradient-to-t from-forest-950 via-forest-950/20 to-transparent" />
                  <span className={cn("absolute left-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider", BADGE[status])}>
                    {status}
                  </span>
                </Link>

                <div className="flex flex-1 flex-col p-4">
                  <p className="text-[10px] uppercase tracking-[0.16em] text-gold/70">{c.category || "Sans catégorie"}</p>
                  <Link
                    to="/studio/formations/$courseId"
                    params={{ courseId: c.id }}
                    preload={false}
                    className="mt-1 line-clamp-2 font-display text-[16px] leading-snug text-ivory hover:text-gold"
                  >
                    {c.title}
                  </Link>

                  <div className="mt-3 flex flex-wrap gap-2 text-[10.5px] text-mist/50">
                    <span>{c.modules_count} module(s)</span>
                    <span>·</span>
                    <span>{c.lessons_count} leçon(s)</span>
                    <span>·</span>
                    <span>{c.is_free ? "Gratuite" : fcfa(c.price_fcfa)}</span>
                  </div>

                  <div className="mt-3">
                    <div className="flex items-center justify-between text-[10.5px] text-mist/45">
                      <span className="flex items-center gap-1">
                        <Users className="h-3 w-3" /> {c.enrollments_count} inscrit(s)
                      </span>
                      <span className="font-data text-gold">{c.avg_progress} %</span>
                    </div>
                    <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-white/10">
                      <div className="h-full rounded-full bg-gold/70" style={{ width: `${c.avg_progress}%` }} />
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-white/[0.07] pt-3">
                    <Link
                      to="/studio/formations/$courseId"
                      params={{ courseId: c.id }}
                      preload={false}
                      className="inline-flex items-center gap-1 rounded-full bg-gold/15 px-3 py-1.5 text-[11px] font-medium text-gold"
                    >
                      <Pencil className="h-3 w-3" /> Programme
                    </Link>
                    <Link
                      to="/studio/formations/$courseId/parametres"
                      params={{ courseId: c.id }}
                      preload={false}
                      className="inline-flex items-center gap-1 rounded-full border border-white/10 px-3 py-1.5 text-[11px] text-mist/65"
                    >
                      <Settings2 className="h-3 w-3" /> Paramètres
                    </Link>
                    <Link
                      to="/studio/formations/$courseId/apercu"
                      params={{ courseId: c.id }}
                      preload={false}
                      className="inline-flex items-center gap-1 rounded-full border border-white/10 px-3 py-1.5 text-[11px] text-mist/65"
                    >
                      <Eye className="h-3 w-3" /> Aperçu
                    </Link>
                    <button
                      onClick={() => run(c.id, () => duplicate({ data: { courseId: c.id } }), "Formation dupliquée")}
                      disabled={busyId === c.id}
                      className="inline-flex items-center gap-1 rounded-full border border-white/10 px-3 py-1.5 text-[11px] text-mist/65 disabled:opacity-40"
                    >
                      <Copy className="h-3 w-3" /> Dupliquer
                    </button>
                    {status === "publiée" ? (
                      <button
                        onClick={() => run(c.id, () => setStatus({ data: { courseId: c.id, status: "brouillon" } }), "Formation dépubliée")}
                        disabled={busyId === c.id}
                        className="inline-flex items-center gap-1 rounded-full border border-white/10 px-3 py-1.5 text-[11px] text-mist/65 disabled:opacity-40"
                      >
                        <Undo2 className="h-3 w-3" /> Dépublier
                      </button>
                    ) : status === "brouillon" ? (
                      <button
                        onClick={() => run(c.id, () => setStatus({ data: { courseId: c.id, status: "publiée" } }), "Formation publiée")}
                        disabled={busyId === c.id}
                        className="inline-flex items-center gap-1 rounded-full bg-gold px-3 py-1.5 text-[11px] font-semibold text-forest-950 disabled:opacity-40"
                      >
                        <Send className="h-3 w-3" /> Publier
                      </button>
                    ) : (
                      <button
                        onClick={() => run(c.id, () => setStatus({ data: { courseId: c.id, status: "brouillon" } }), "Formation restaurée en brouillon")}
                        disabled={busyId === c.id}
                        className="inline-flex items-center gap-1 rounded-full border border-white/10 px-3 py-1.5 text-[11px] text-mist/65 disabled:opacity-40"
                      >
                        <Undo2 className="h-3 w-3" /> Restaurer
                      </button>
                    )}
                    {status !== "archivée" && (
                      <button
                        onClick={() => run(c.id, () => setStatus({ data: { courseId: c.id, status: "archivée" } }), "Formation archivée")}
                        disabled={busyId === c.id}
                        className="inline-flex items-center gap-1 rounded-full border border-red-400/20 px-3 py-1.5 text-[11px] text-red-300 disabled:opacity-40"
                      >
                        <Archive className="h-3 w-3" /> Archiver
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
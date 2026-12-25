import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Eye, Clock, Layers, Star, Users } from "lucide-react";
import { getStudioPreview } from "@/lib/studio";
import { Image } from "@/components/ui/image";
import { LESSON_TYPE_META } from "@/components/studio/lessonTypes";
import { fcfa } from "@/lib/format";

export const Route = createFileRoute("/_authed/studio/formations/$courseId_/apercu")({
  loader: async ({ params }) => getStudioPreview({ data: { courseId: params.courseId } }),
  component: CoursePreview,
  head: () => ({ meta: [{ title: "Prévisualisation — Studio pédagogique" }] }),
});

const FORMAT_LABELS = {
  en_ligne: "Entièrement en ligne",
  presentiel: "En présentiel",
  hybride: "Hybride",
  direct: "En direct",
  autonome: "Autonome",
};

function CoursePreview() {
  const { course, modules, lessons, academy } = Route.useLoaderData();
  const totalMinutes = lessons.reduce((s, l) => s + (l.duration_min ?? 0), 0);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          to="/studio/formations/$courseId"
          params={{ courseId: course.id }}
          preload={false}
          className="inline-flex items-center gap-1.5 text-[11.5px] text-mist/45 hover:text-ivory"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Retour à l'éditeur
        </Link>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/35 bg-gold/[0.07] px-3 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-gold">
          <Eye className="h-3 w-3" /> Aperçu coach · aucune inscription créée
        </span>
      </div>

      {/* Héro façon fiche publique */}
      <section className="relative mt-4 overflow-hidden rounded-3xl border border-white/10">
        {course.cover_url ? (
          <Image src={course.cover_url} alt="" className="absolute inset-0 h-full w-full" />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-forest-800 to-forest-950" />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-forest-950 via-forest-950/90 to-forest-950/40" />
        <div className="relative grid gap-6 px-5 py-10 sm:px-8 lg:grid-cols-[1.5fr_1fr] lg:py-12">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <span className="rounded-full bg-gold/15 px-3 py-1 font-semibold uppercase tracking-[0.16em] text-gold">
                {course.category || "Formation"}
              </span>
              {course.level && <span className="text-mist/55">{course.level}</span>}
              <span className="text-mist/55">{FORMAT_LABELS[course.format] ?? "En ligne"}</span>
            </div>
            <h1 className="mt-3 font-display text-[clamp(1.7rem,4vw,2.6rem)] leading-tight text-ivory">
              {course.title}
            </h1>
            {course.subtitle && <p className="mt-2 text-[14px] text-gold-soft/90">{course.subtitle}</p>}
            {course.description && (
              <p className="mt-3 max-w-2xl text-[13px] leading-relaxed text-mist/65">{course.description}</p>
            )}
            <div className="mt-5 flex flex-wrap items-center gap-4 text-[12px] text-mist/60">
              <span className="flex items-center gap-1.5"><Layers className="h-3.5 w-3.5 text-gold/70" /> {modules.length} module(s)</span>
              <span className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5 text-gold/70" /> {lessons.length} leçon(s){totalMinutes ? ` · ${Math.round(totalMinutes)} min` : ""}</span>
              {course.trainer && <span className="flex items-center gap-1.5"><Users className="h-3.5 w-3.5 text-gold/70" /> {course.trainer}</span>}
            </div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-forest-950/70 p-5 backdrop-blur">
            <p className="text-[10.5px] uppercase tracking-[0.18em] text-mist/45">Tarif</p>
            <p className="mt-1 font-data text-2xl font-semibold text-gold">
              {course.is_free ? "Gratuite" : fcfa(course.price_fcfa)}
            </p>
            {!course.is_free && course.promo_price_fcfa > 0 && (
              <p className="mt-1 text-[11.5px] text-mist/50">
                Promotion : {fcfa(course.promo_price_fcfa)}
                {course.promo_end ? ` jusqu'au ${String(course.promo_end).slice(0, 10)}` : ""}
              </p>
            )}
            {course.format === "presentiel" || course.format === "hybride" ? (
              <p className="mt-3 text-[11.5px] text-mist/55">
                {course.start_date ? `Début : ${String(course.start_date).slice(0, 10)}` : "Dates à préciser"}
                {course.location ? ` · ${course.location}` : ""}
              </p>
            ) : null}
            {course.start_date && course.format === "direct" && (
              <p className="mt-3 text-[11.5px] text-mist/55">Début : {String(course.start_date).slice(0, 10)}</p>
            )}
            <div className="mt-4 rounded-xl border border-white/10 px-3 py-2 text-[11px] text-mist/45">
              Bouton d'inscription affiché aux visiteurs une fois la formation publiée.
            </div>
          </div>
        </div>
      </section>

      {/* Programme */}
      <div className="mt-5 grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <div className="rounded-2xl border border-white/10 bg-forest-900/50 p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-mist/45">Programme</p>
          {modules.length === 0 ? (
            <p className="mt-3 text-[12.5px] text-mist/40">Aucun module pour l'instant.</p>
          ) : (
            <div className="mt-4 space-y-4">
              {modules.map((m, mi) => (
                <div key={m.id}>
                  <p className="text-[13px] font-semibold text-ivory">
                    <span className="mr-2 font-data text-gold/60">{String(mi + 1).padStart(2, "0")}</span>
                    {m.title}
                  </p>
                  {m.description && <p className="mt-1 text-[11.5px] text-mist/45">{m.description}</p>}
                  <div className="mt-2 space-y-1">
                    {lessons
                      .filter((l) => l.module_id === m.id)
                      .map((l) => {
                        const meta = LESSON_TYPE_META[l.lesson_type] ?? LESSON_TYPE_META.texte;
                        const Icon = meta.icon;
                        return (
                          <div key={l.id} className="flex items-center gap-2 rounded-lg bg-forest-950/40 px-2.5 py-2">
                            <Icon className="h-3.5 w-3.5 shrink-0 text-gold/70" />
                            <span className="min-w-0 flex-1 truncate text-[12px] text-ivory/85">{l.title}</span>
                            {l.is_free_preview && (
                              <span className="flex shrink-0 items-center gap-1 rounded-full bg-gold/10 px-2 py-0.5 text-[9.5px] text-gold">
                                <Star className="h-2.5 w-2.5 fill-current" /> Découverte
                              </span>
                            )}
                            <span className="shrink-0 font-data text-[10px] text-mist/35">{l.duration_min || 0}′</span>
                          </div>
                        );
                      })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-4">
          {(course.objectives?.length > 0 || course.skills?.length > 0) && (
            <div className="rounded-2xl border border-white/10 bg-forest-900/50 p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-mist/45">Ce que vous apprendrez</p>
              <ul className="mt-3 space-y-1.5 text-[12px] text-mist/65">
                {[...(course.objectives ?? []), ...(course.skills ?? [])].slice(0, 8).map((o) => (
                  <li key={o} className="flex gap-2"><span className="text-gold">•</span>{o}</li>
                ))}
              </ul>
            </div>
          )}
          {course.prerequisites?.length > 0 && (
            <div className="rounded-2xl border border-white/10 bg-forest-900/50 p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-mist/45">Prérequis</p>
              <ul className="mt-3 space-y-1.5 text-[12px] text-mist/65">
                {course.prerequisites.map((o) => (
                  <li key={o} className="flex gap-2"><span className="text-gold">•</span>{o}</li>
                ))}
              </ul>
            </div>
          )}
          {course.long_description && (
            <div className="rounded-2xl border border-white/10 bg-forest-900/50 p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-mist/45">Présentation détaillée</p>
              <p className="mt-3 whitespace-pre-wrap text-[12px] leading-relaxed text-mist/60">{course.long_description}</p>
            </div>
          )}
          <div className="rounded-2xl border border-white/10 bg-forest-900/50 p-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-mist/45">Académie</p>
            <p className="mt-2 font-display text-[15px] text-ivory">{academy.name}</p>
            {academy.coach_name && <p className="text-[11.5px] text-mist/45">Avec {academy.coach_name}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
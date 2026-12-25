import { useState } from "react";
import { createFileRoute, Link, useNavigate, notFound } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Check, Clock, Layers, Loader2, Play, Star, Users, ArrowRight } from "lucide-react";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import { getCourseDetail } from "@/lib/publicQueries";
import { enrollCourse } from "@/lib/studentSpace";
import { useAuth } from "@/lib/AuthContext";
import { effectiveCoursePrice, fcfa } from "@/lib/format";
import { COACH_PORTRAIT, COACH_BOOK_1, COACH_BOOK_2, COACH_BOOK_3 } from "@/lib/sampleContent";

export const Route = createFileRoute("/formations/$courseId")({
  loader: async ({ params }) => {
    const data = await getCourseDetail({ data: { slug: params.courseId } });
    if (!data) throw notFound();
    return data;
  },
  component: CourseDetail,
});

function CourseDetail() {
  const { course, modules, lessons } = Route.useLoaderData();
  const resources = Array.from(new Set(lessons.flatMap((l) => l.resources ?? [])));
  const { isAuthenticated, isLoadingAuth, navigateToLogin } = useAuth();
  const navigate = useNavigate();
  const enroll = useServerFn(enrollCourse);
  const [loading, setLoading] = useState(false);
  const price = effectiveCoursePrice(course);
  const discounted = !course.is_free && price < (Number(course.price_fcfa) || 0);

  const start = async () => {
    if (!isAuthenticated) {
      navigateToLogin();
      return;
    }
    // Formation payante : passage obligé par le tunnel de paiement.
    if (course.is_free !== true) {
      navigate({ to: "/formations/$courseId/paiement", params: { courseId: course.id } });
      return;
    }
    setLoading(true);
    try {
      await enroll({ data: { courseId: course.id } });
      navigate({ to: "/apprentissage/$courseId", params: { courseId: course.id } });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-forest-900">
      <SiteHeader />
      <main className="pt-24">
        <section className="relative overflow-hidden">
          <img src={course.cover_url} alt="" className="absolute inset-0 h-full w-full object-cover opacity-30" />
          <div className="absolute inset-0 bg-gradient-to-r from-forest-950 via-forest-950/90 to-forest-950/40" />
          <div className="relative mx-auto grid max-w-[1240px] gap-10 px-5 py-16 sm:px-8 lg:grid-cols-[1.4fr_1fr] lg:py-20">
            <div>
              <div className="flex flex-wrap items-center gap-3 text-[11px]">
                <span className="rounded-full bg-gold/15 px-3 py-1 font-semibold uppercase tracking-[0.16em] text-gold">
                  {course.category}
                </span>
                <span className="text-mist/50">{course.level}</span>
                <span className="flex items-center gap-1 text-mist/50">
                  <Star className="h-3.5 w-3.5 fill-gold text-gold" /> {course.rating}
                </span>
              </div>
              <h1 className="mt-5 max-w-2xl font-display text-[clamp(2rem,4.6vw,3.3rem)] leading-[1.06] text-ivory">
                {course.title}
              </h1>
              <p className="mt-5 max-w-xl text-[14.5px] leading-relaxed text-mist/70">
                {course.long_description || course.description}
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-6 text-[12.5px] text-mist/60">
                <span className="flex items-center gap-2"><Clock className="h-4 w-4 text-gold/70" />{course.duration_hours} heures</span>
                <span className="flex items-center gap-2"><Layers className="h-4 w-4 text-gold/70" />{course.modules_count} modules</span>
                {course.students_count > 0 && (
                  <span className="flex items-center gap-2"><Users className="h-4 w-4 text-gold/70" />{course.students_count.toLocaleString("fr-FR")} étudiants</span>
                )}
              </div>
            </div>

            <div className="rounded-3xl border border-white/15 bg-forest-900/80 p-6 backdrop-blur">
              <p className="font-data text-2xl font-semibold text-gold">
                {course.is_free ? "Accès libre" : fcfa(price)}
              </p>
              {discounted && (
                <p className="mt-1 text-[11.5px] text-mist/40 line-through">{fcfa(course.price_fcfa)}</p>
              )}
              <p className="mt-1 text-[11.5px] text-mist/45">
                {course.is_free ? "Aucun paiement requis" : "Paiement sécurisé en ligne par carte bancaire"}
              </p>
              <button
                onClick={start}
                disabled={loading || isLoadingAuth}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-gold py-3.5 text-[13.5px] font-semibold text-forest-950 transition-colors hover:bg-gold-soft disabled:opacity-60"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                {course.is_free ? "Commencer gratuitement" : "Acheter cette formation"}
              </button>
              <ul className="mt-6 space-y-2.5 text-[12.5px] text-mist/60">
                {["Accès à vie au contenu", "Ressources téléchargeables", "Quiz et exercices corrigés", "Certificat de réussite", "Mentor IA inclus"].map((f) => (
                  <li key={f} className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 shrink-0 text-gold" /> {f}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-[1240px] px-5 py-14 sm:px-8">
          <div className="grid gap-12 lg:grid-cols-[1.4fr_1fr]">
            <div>
              <h2 className="font-display text-2xl text-ivory">Objectifs pédagogiques</h2>
              <div className="mt-5 space-y-3">
                {(course.objectives ?? []).map((o) => (
                  <div key={o} className="flex items-start gap-3 rounded-xl border border-white/10 bg-forest-900/40 p-4">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                    <p className="text-[13px] leading-relaxed text-mist/75">{o}</p>
                  </div>
                ))}
              </div>

              <h2 className="mt-12 font-display text-2xl text-ivory">Programme</h2>
              <div className="mt-5 space-y-3">
                {modules.map((m, i) => {
                  const modLessons = lessons.filter((l) => l.module_id === m.id);
                  return (
                    <div key={m.id} className="rounded-2xl border border-white/10 bg-forest-900/40 p-5">
                      <div className="flex items-center justify-between gap-3">
                        <p className="font-display text-[15px] text-ivory">
                          <span className="mr-2 font-data text-[11px] text-gold/60">0{i + 1}</span>
                          {m.title}
                        </p>
                        <span className="shrink-0 text-[11px] text-mist/40">{m.duration_min} min</span>
                      </div>
                      <ul className="mt-3 space-y-2 border-t border-white/5 pt-3">
                        {modLessons.map((l) => (
                          <li key={l.id} className="flex items-center justify-between gap-3 text-[12.5px] text-mist/60">
                            <span className="flex items-center gap-2 truncate">
                              <Play className="h-3 w-3 shrink-0 text-gold/50" /> {l.title}
                            </span>
                            <span className="shrink-0 text-[10.5px] text-mist/35">{l.duration_min} min</span>
                          </li>
                        ))}
                        {!modLessons.length && <li className="text-[12px] text-mist/35">Contenu en préparation</li>}
                      </ul>
                    </div>
                  );
                })}
              </div>

              <h2 className="mt-12 font-display text-2xl text-ivory">Le coach</h2>
              <p className="mt-3 max-w-2xl text-[13px] leading-relaxed text-mist/60">
                Simon Ouédraogo forme et accompagne depuis Ouagadougou. Sa méthode : la conviction,
                la discipline et l'action.
              </p>
              <div className="mt-5 grid grid-cols-3 gap-3 sm:gap-4">
                {[COACH_BOOK_1, COACH_BOOK_2, COACH_BOOK_3].map((src) => (
                  <div key={src} className="aspect-[3/4] overflow-hidden rounded-2xl border border-white/10">
                    <img src={src} alt="Coach Simon" className="h-full w-full object-cover" />
                  </div>
                ))}
              </div>
            </div>

            <aside className="space-y-4">
              <div className="rounded-2xl border border-white/10 bg-forest-900/40 p-5">
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-gold/70">Formateur</p>
                <div className="mt-3 flex items-center gap-4">
                  <img
                    src={COACH_PORTRAIT}
                    alt="Portrait du Coach Simon"
                    className="h-16 w-16 shrink-0 rounded-2xl object-cover object-top ring-1 ring-gold/30"
                  />
                  <div>
                    <p className="font-display text-lg leading-tight text-ivory">
                      {course.instructor || "Coach Simon"}
                    </p>
                    <p className="mt-1 text-[11.5px] leading-relaxed text-mist/55">
                      Mentor, écrivain et conférencier à Ouagadougou — plus de dix ans de mentorat
                      et 11 900+ membres dans la communauté Ma Richesse Massife.
                    </p>
                  </div>
                </div>
              </div>
              {resources.length > 0 && (
                <div className="rounded-2xl border border-white/10 bg-forest-900/40 p-5">
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-gold/70">
                    Ressources incluses
                  </p>
                  <ul className="mt-3 space-y-2 text-[12.5px] text-mist/65">
                    {resources.map((r) => (
                      <li key={r} className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 shrink-0 text-gold" /> {r}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="rounded-2xl border border-gold/25 bg-gold/[0.06] p-5">
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-gold">Mentor IA inclus</p>
                <p className="mt-2 text-[12.5px] leading-relaxed text-mist/65">
                  Posez vos questions chapitre par chapitre, demandez un plan de révision ou un
                  exercice pratique adapté à votre niveau.
                </p>
                <Link to="/rejoindre" className="mt-3 inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-gold">
                  Découvrir <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </aside>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
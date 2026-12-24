import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import SectionHeading from "@/components/site/SectionHeading";
import Reveal from "@/components/site/Reveal";
import Hero from "@/components/home/Hero";
import Rail from "@/components/home/Rail";
import CourseCard from "@/components/home/CourseCard";
import NextEvent from "@/components/home/NextEvent";
import CoachSpotlight from "@/components/home/CoachSpotlight";
import MediaRail from "@/components/home/MediaRail";
import PathsSection from "@/components/home/PathsSection";
import FaqSection from "@/components/home/FaqSection";
import AudienceSection, { AudienceCta } from "@/components/home/AudienceSection";
import { getHome } from "@/lib/publicQueries";

export const Route = createFileRoute("/")({
  loader: async () => {
    try {
      return await getHome();
    } catch {
      return { error: true, courses: [], nextEvent: null, books: [], podcasts: [], paths: [] };
    }
  },
  pendingComponent: HomeLoading,
  component: HomePage,
  head: () => ({
    meta: [
      { title: "Simon Academy 360° — De l'inspiration à l'action" },
      {
        name: "description",
        content:
          "Formations, conférences, bibliothèque et mentor IA : l'académie du Coach Simon à Ouagadougou pour transformer vos ambitions en réalisations.",
      },
    ],
  }),
});

function HomeLoading() {
  return (
    <div className="min-h-screen bg-forest-900">
      <SiteHeader />
      <main className="mx-auto max-w-[1240px] px-5 pt-40 pb-24 sm:px-8">
        <p className="text-[11px] font-semibold uppercase tracking-[0.32em] text-gold/70">Chargement…</p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-52 animate-pulse rounded-2xl border border-white/10 bg-forest-900/50" />
          ))}
        </div>
      </main>
    </div>
  );
}

function EmptyLine({ children }) {
  return (
    <p className="rounded-2xl border border-dashed border-white/15 p-10 text-center text-[13px] text-mist/45">
      {children}
    </p>
  );
}

function HomePage() {
  const { courses, nextEvent, books, podcasts, paths, error } = Route.useLoaderData();

  return (
    <div className="bg-forest-900">
      <SiteHeader />
      <main>
        <Hero />

        {error && (
          <div className="mx-auto max-w-[1240px] px-5 pt-8 sm:px-8">
            <p className="rounded-2xl border border-gold/25 bg-gold/[0.06] px-5 py-3 text-[12.5px] text-mist/70">
              Certains contenus n'ont pas pu être chargés pour le moment. Réessayez dans un instant.
            </p>
          </div>
        )}

        <section className="mx-auto max-w-[1240px] px-5 py-20 sm:px-8 sm:py-28">
          <SectionHeading
            eyebrow="Les formations populaires"
            title="Ce que les autres"
            accent="ont choisi."
            description="Des parcours conçus pour produire un résultat mesurable, pas seulement de l'inspiration."
            action={
              <Link to="/formations" className="group inline-flex items-center gap-2 text-sm font-semibold text-gold">
                Tout le catalogue
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
            }
          />
          <div className="mt-12">
            {courses.length ? (
              <Rail>
                {courses.slice(0, 6).map((course) => (
                  <CourseCard key={course.id} course={course} />
                ))}
              </Rail>
            ) : (
              <EmptyLine>Les formations seront publiées ici très bientôt.</EmptyLine>
            )}
          </div>
        </section>

        <section className="mx-auto max-w-[1240px] px-5 pb-20 sm:px-8 sm:pb-28">
          {nextEvent ? (
            <NextEvent event={nextEvent} />
          ) : (
            <EmptyLine>
              Aucune conférence n'est programmée pour le moment.{" "}
              <Link to="/conferences" className="font-semibold text-gold">
                Voir les événements
              </Link>
            </EmptyLine>
          )}
        </section>

        <section className="mx-auto max-w-[1240px] px-5 pb-20 sm:px-8 sm:pb-28">
          <CoachSpotlight />
        </section>

        <section className="border-y border-white/10 bg-forest-950/40">
          <div className="mx-auto max-w-[1240px] px-5 py-20 sm:px-8 sm:py-24">
            <SectionHeading
              eyebrow="Pour qui ?"
              title="Quatre points de départ,"
              accent="une même exigence."
              description="L'académie accueille des profils très différents, mais un seul type de personne : celle qui décide d'agir."
            />
            <div className="mt-12">
              <AudienceSection />
              <AudienceCta />
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-[1240px] px-5 py-20 sm:px-8 sm:py-28">
          <SectionHeading
            eyebrow="La bibliothèque"
            title="Les livres"
            accent="du coach."
            action={
              <Link to="/bibliotheque" className="inline-flex items-center gap-2 text-sm font-semibold text-gold">
                Explorer la bibliothèque <ArrowRight className="h-4 w-4" />
              </Link>
            }
          />
          <div className="mt-12">
            {books.length ? (
              <MediaRail items={books} />
            ) : (
              <EmptyLine>Les livres et livres audio seront publiés ici très bientôt.</EmptyLine>
            )}
          </div>
        </section>

        <section className="mx-auto max-w-[1240px] px-5 pb-20 sm:px-8 sm:pb-28">
          <SectionHeading
            eyebrow="Podcasts récents"
            title="Écoutez,"
            accent="partout."
            action={
              <Link to="/bibliotheque" className="inline-flex items-center gap-2 text-sm font-semibold text-gold">
                Tous les épisodes <ArrowRight className="h-4 w-4" />
              </Link>
            }
          />
          <div className="mt-12">
            {podcasts.length ? (
              <MediaRail items={podcasts} />
            ) : (
              <EmptyLine>Les podcasts seront publiés ici très bientôt.</EmptyLine>
            )}
          </div>
        </section>

        <section className="mx-auto max-w-[1240px] px-5 pb-20 sm:px-8 sm:pb-28">
          <SectionHeading
            eyebrow="Parcours de transformation"
            title="Choisissez votre"
            accent="métamorphose."
            description="Chaque parcours combine formations, défis quotidiens et accompagnement du mentor IA."
          />
          <div className="mt-12">
            {paths.length ? (
              <PathsSection paths={paths.slice(0, 3)} />
            ) : (
              <EmptyLine>Les parcours seront publiés ici très bientôt.</EmptyLine>
            )}
          </div>
        </section>

        <section className="mx-auto max-w-[1240px] px-5 pb-20 sm:px-8 sm:pb-28">
          <FaqSection />
        </section>

        <section className="border-t border-white/10 bg-forest-950">
          <div className="mx-auto max-w-[1240px] px-5 py-20 text-center sm:px-8 sm:py-24">
            <Reveal>
              <h2 className="mx-auto max-w-2xl font-display text-[clamp(2rem,4.6vw,3.4rem)] leading-[1.08] text-ivory">
                La meilleure version de vous <span className="italic text-gold">commence aujourd'hui.</span>
              </h2>
              <p className="mx-auto mt-6 max-w-md text-[14.5px] leading-relaxed text-mist/60">
                Rejoignez l'académie, faites votre diagnostic et recevez un parcours adapté à votre
                situation réelle.
              </p>
              <div className="mt-9 flex flex-wrap justify-center gap-3">
                <Link
                  to="/rejoindre"
                  className="rounded-full bg-gold px-7 py-4 text-sm font-semibold text-forest-950 transition-colors hover:bg-gold-soft"
                >
                  Rejoindre l'académie
                </Link>
                <Link
                  to="/demo"
                  className="rounded-full border border-white/20 px-7 py-4 text-sm font-medium text-ivory transition-colors hover:border-gold/40"
                >
                  Voir les espaces de démonstration
                </Link>
              </div>
            </Reveal>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
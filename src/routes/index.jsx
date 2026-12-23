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
import { COURSES, NEXT_EVENT, MEDIA_BOOKS, MEDIA_PODCASTS, PATHS } from "@/lib/sampleContent";

export const Route = createFileRoute("/")({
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

function HomePage() {
  return (
    <div className="bg-forest-900">
      <SiteHeader />
      <main>
        <Hero />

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
            <Rail>
              {COURSES.slice(0, 6).map((course) => (
                <CourseCard key={course.id} course={course} />
              ))}
            </Rail>
          </div>
        </section>

        <section className="mx-auto max-w-[1240px] px-5 pb-20 sm:px-8 sm:pb-28">
          <NextEvent event={NEXT_EVENT} />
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
            <MediaRail items={MEDIA_BOOKS} />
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
            <MediaRail items={MEDIA_PODCASTS} />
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
            <PathsSection paths={PATHS} />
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
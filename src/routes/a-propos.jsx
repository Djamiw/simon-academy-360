import { createFileRoute, Link } from "@tanstack/react-router";
import { Quote, ArrowRight } from "lucide-react";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import Reveal from "@/components/site/Reveal";
import { COACH_IMAGE, HERO_IMAGE } from "@/lib/sampleContent";

export const Route = createFileRoute("/a-propos")({
  component: AboutPage,
  head: () => ({
    meta: [
      { title: "Le coach & l'académie — Simon Academy 360°" },
      { name: "description", content: "L'histoire, la méthode et les convictions du Coach Simon, à Ouagadougou." },
    ],
  }),
});

const TIMELINE = [
  ["GCAP 1 → 10", "Dix premières éditions de la Grande Conférence de l'Abondance et de la Prospérité."],
  ["30 mars 2024", "Dédicace de « La Puissance de l'Auto-Éducation » à Ouagadougou."],
  ["2026", "Pose de la première pierre du Hope Givers Conferences, le campus de la communauté Ma Richesse Massife."],
  ["19 — 22 nov. 2026", "GCAP 11 : 96 heures d'immersion et de transformation totale à Ouaga 2000."],
];

const VALUES = [
  ["Exigence", "Un contenu dense, vérifié, utilisable dès le lendemain."],
  ["Proximité", "Un accompagnement humain, ancré dans les réalités locales."],
  ["Transparence", "Aucune promesse de richesse, aucun raccourci dangereux."],
  ["Transmission", "Ce qui est appris doit être partagé, pas gardé."],
];

export default function AboutPage() {
  return (
    <div className="bg-forest-900">
      <SiteHeader />
      <main className="pt-24">
        <section className="relative overflow-hidden">
          <img src={HERO_IMAGE} alt="" className="absolute inset-0 h-full w-full object-cover opacity-20" />
          <div className="absolute inset-0 bg-gradient-to-b from-forest-950/80 via-forest-950/90 to-forest-900" />
          <div className="relative mx-auto max-w-[1240px] px-5 py-20 sm:px-8">
            <p className="text-[11px] font-semibold uppercase tracking-[0.32em] text-gold/80">À propos</p>
            <h1 className="mt-4 max-w-3xl font-display text-[clamp(2.2rem,5.4vw,4rem)] leading-[1.03] text-ivory">
              Une académie née d'une conviction : <span className="italic text-gold">le potentiel africain n'attend pas.</span>
            </h1>
          </div>
        </section>

        <section className="mx-auto max-w-[1240px] px-5 py-16 sm:px-8">
          <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:items-start">
            <div className="overflow-hidden rounded-2xl border border-white/10">
              <img src={COACH_IMAGE} alt="Coach Simon" className="w-full object-cover" />
            </div>
            <div>
              <h2 className="font-display text-2xl text-ivory">Simon Ouédraogo</h2>
              <p className="mt-1 text-[12px] uppercase tracking-[0.2em] text-gold/70">
                Mentor · Écrivain · Conférencier
              </p>
              <div className="mt-6 space-y-4 text-[14px] leading-[1.85] text-mist/70">
                <p>
                  Mentor, écrivain et conférencier, le Coach Simon Ouédraogo accompagne depuis plus de
                  dix ans des femmes et des hommes vers un succès responsable.
                </p>
                <p>
                  Sa démarche, ancrée dans la psychologie appliquée et la métaphysique, exige
                  discipline, lecture et auto-éducation. Son ouvrage « La Puissance de l'Auto-Éducation »
                  fonde la communauté Ma Richesse Massife — plus de 11 900 membres — et le projet du
                  Hope Givers Conferences, un campus moderne au cœur de Ouagadougou.
                </p>
                <p>
                  De GCAP 1 à GCAP 11, il a réuni des milliers de participants autour de l'abondance et
                  de la prospérité, et porte la vision d'une jeunesse africaine formée, consciente et
                  autonome.
                </p>
              </div>
              <div className="mt-8 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                <Quote className="h-6 w-6 text-gold/60" />
                <p className="mt-3 text-[13.5px] italic leading-relaxed text-mist/75">
                  « All is in your mind. Tout est dans votre esprit. »
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="border-y border-white/10 bg-forest-950/40">
          <div className="mx-auto max-w-[1240px] px-5 py-16 sm:px-8">
            <h2 className="font-display text-2xl text-ivory">Le parcours</h2>
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {TIMELINE.map(([year, text], i) => (
                <Reveal key={year} delay={i * 0.05}>
                  <div className="border-l border-gold/25 pl-5">
                    <p className="font-data text-lg font-semibold text-gold">{year}</p>
                    <p className="mt-2 text-[13px] leading-relaxed text-mist/65">{text}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-[1240px] px-5 py-16 sm:px-8">
          <h2 className="font-display text-2xl text-ivory">Nos convictions</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {VALUES.map(([title, text]) => (
              <div key={title} className="rounded-2xl border border-white/10 bg-forest-900/40 p-5">
                <p className="font-display text-[15px] text-ivory">{title}</p>
                <p className="mt-2 text-[12.5px] leading-relaxed text-mist/55">{text}</p>
              </div>
            ))}
          </div>

          <div className="mt-14 rounded-3xl border border-gold/25 bg-gradient-to-br from-gold/[0.10] to-transparent p-8 text-center sm:p-12">
            <h2 className="font-display text-[clamp(1.7rem,3.6vw,2.6rem)] leading-tight text-ivory">
              Venez voir de vos yeux <span className="italic text-gold">ce que devient une ambition.</span>
            </h2>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link to="/rejoindre" className="group inline-flex items-center gap-2 rounded-full bg-gold px-6 py-3.5 text-[13px] font-semibold text-forest-950">
                Rejoindre l'académie <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
              <Link to="/conferences" className="rounded-full border border-white/20 px-6 py-3.5 text-[13px] font-medium text-ivory">
                Voir les conférences
              </Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
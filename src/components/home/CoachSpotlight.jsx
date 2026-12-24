import { Link } from "@tanstack/react-router";
import { Quote, ArrowUpRight } from "lucide-react";
import Reveal from "@/components/site/Reveal";
import { COACH_IMAGE } from "@/lib/sampleContent";

export default function CoachSpotlight() {
  return (
    <Reveal>
      <div className="grid items-center gap-12 lg:grid-cols-[0.85fr_1.15fr]">
        <div className="relative">
          <div className="absolute -inset-3 rounded-3xl border border-gold/15" />
          <div className="relative overflow-hidden rounded-2xl">
            <img src={COACH_IMAGE} alt="Portrait du Coach Simon" className="w-full object-cover" />
            <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-forest-950 to-transparent" />
          </div>
        </div>

        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.32em] text-gold/85">
            Le coach
          </p>
          <h2 className="mt-4 font-display text-[clamp(1.9rem,4vw,3rem)] leading-[1.08] text-ivory">
            Simon Ouédraogo,<br />
            <span className="italic text-gold">artisan de potentiels.</span>
          </h2>
          <p className="mt-6 max-w-xl text-[15px] leading-[1.8] text-mist/70">
            Mentor, écrivain et conférencier, le Coach Simon Ouédraogo accompagne depuis plus de dix
            ans des femmes et des hommes vers un succès responsable. Sa démarche, ancrée dans la
            psychologie appliquée et la métaphysique, exige discipline, lecture et auto-éducation.
          </p>

          <div className="mt-8 grid grid-cols-2 gap-5 sm:grid-cols-3">
            {[
              ["10+ ans", "de mentorat"],
              ["11 900+", "membres de la communauté"],
              ["50+", "pays atteints"],
            ].map(([v, l]) => (
              <div key={l} className="border-l border-gold/25 pl-4">
                <p className="font-data text-lg font-semibold text-ivory">{v}</p>
                <p className="mt-0.5 text-[11px] uppercase tracking-[0.12em] text-mist/45">{l}</p>
              </div>
            ))}
          </div>

          <div className="mt-9 flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <Quote className="h-7 w-7 shrink-0 text-gold/60" />
            <p className="text-[13.5px] italic leading-relaxed text-mist/75">
              « All is in your mind. Tout est dans votre esprit. »
            </p>
          </div>

          <Link
            to="/a-propos"
            className="group mt-8 inline-flex items-center gap-2 text-sm font-semibold text-gold"
          >
            Découvrir son parcours
            <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
        </div>
      </div>
    </Reveal>
  );
}
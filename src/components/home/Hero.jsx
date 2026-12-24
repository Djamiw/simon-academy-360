import { Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { ArrowRight, Play, Ticket } from "lucide-react";
import { HERO_IMAGE } from "@/lib/sampleContent";

const ease = [0.22, 1, 0.36, 1];

export default function Hero() {
  return (
    <section className="relative min-h-[100svh] overflow-hidden">
      <div className="absolute inset-0">
        <img
          src={HERO_IMAGE}
          alt="Le Coach Simon sur scène devant son audience"
          className="h-full w-full animate-slow-zoom object-cover object-[62%_center]"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-forest-950 via-forest-950/85 to-forest-950/10" />
        <div className="absolute inset-0 bg-gradient-to-t from-forest-950 via-transparent to-forest-950/60" />
        <div className="absolute inset-0 vignette" />
      </div>

      <div className="relative mx-auto flex min-h-[100svh] max-w-[1240px] flex-col justify-center px-5 pb-28 pt-32 sm:px-8">
        <motion.p
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease }}
          className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.34em] text-gold/85"
        >
          <span className="h-px w-10 bg-gold/50" />
          Académie de transformation · Ouagadougou
        </motion.p>

        <motion.h1
          initial={{ opacity: 0, y: 26 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.95, delay: 0.1, ease }}
          className="mt-7 max-w-3xl font-display text-[clamp(2.9rem,7.4vw,5.6rem)] font-medium leading-[0.98] tracking-[-0.02em] text-ivory"
        >
          De l'inspiration
          <br />
          <span className="italic text-gold">à l'action.</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.22, ease }}
          className="mt-8 max-w-xl text-[15px] leading-[1.75] text-mist/75 sm:text-base"
        >
          Découvrez votre potentiel, développez vos compétences et transformez vos ambitions en
          réalisations concrètes.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.34, ease }}
          className="mt-10 flex flex-wrap items-center gap-3"
        >
          <Link
            to="/rejoindre"
            className="group inline-flex items-center gap-2.5 rounded-full bg-gold px-7 py-4 text-sm font-semibold text-forest-950 transition-all hover:bg-gold-soft hover:shadow-[0_18px_50px_-18px_rgba(241,198,127,0.85)]"
          >
            Trouver mon parcours
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </Link>
          <Link
            to="/conferences"
            className="inline-flex items-center gap-2.5 rounded-full border border-white/20 bg-white/5 px-6 py-4 text-sm font-medium text-ivory backdrop-blur transition-colors hover:border-gold/40 hover:bg-white/10"
          >
            <Ticket className="h-4 w-4 text-gold" />
            Découvrir les conférences
          </Link>
          <Link
            to="/a-propos"
            className="inline-flex items-center gap-2.5 rounded-full px-5 py-4 text-sm font-medium text-mist/75 transition-colors hover:text-ivory"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20">
              <Play className="h-3.5 w-3.5 fill-current" />
            </span>
            Voir la présentation
          </Link>
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1, delay: 0.8 }}
        className="absolute inset-x-0 bottom-0 border-t border-white/10 bg-forest-950/40 backdrop-blur-md"
      >
        <div className="mx-auto grid max-w-[1240px] grid-cols-2 divide-x divide-white/10 px-5 sm:px-8 md:grid-cols-4">
          {[
            ["11 900+", "membres de la communauté"],
            ["25 000+", "exemplaires du livre"],
            ["11", "éditions de la GCAP"],
            ["50+", "pays atteints"],
          ].map(([value, label]) => (
            <div key={label} className="px-2 py-5 md:px-6 md:py-6">
              <p className="font-data text-xl font-semibold text-gold md:text-2xl">{value}</p>
              <p className="mt-1 text-[11px] uppercase tracking-[0.18em] text-mist/55">{label}</p>
            </div>
          ))}
        </div>
      </motion.div>
    </section>
  );
}
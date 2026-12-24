import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Play, Ticket, X } from "lucide-react";
import { HERO_IMAGE } from "@/lib/sampleContent";
import { AcademyLink, useAcademyTheme } from "@/components/academy/AcademyThemeContext";
import { withAlpha } from "@/lib/academyTheme";

const ease = [0.22, 1, 0.36, 1];

// Statistiques validées de Simon Academy (contenu réel de l'académie d'origine).
const SIMON_STATS = [
  ["11 900+", "membres de la communauté"],
  ["25 000+", "exemplaires du livre"],
  ["11", "éditions de la GCAP"],
  ["50+", "pays atteints"],
];

// Section principale immersive du modèle Prestige. Sans propriété explicite,
// elle reproduit exactement la section d'origine de Simon Academy.
export default function Hero({
  eyebrow = "Académie de transformation · Ouagadougou",
  title = "De l'inspiration",
  accent = "à l'action.",
  subtitle = "Découvrez votre potentiel, développez vos compétences et transformez vos ambitions en réalisations concrètes.",
  primaryLabel = "Trouver mon parcours",
  primaryKind = "rejoindre",
  secondaryLabel = "Découvrir les conférences",
  secondaryKind = "conferences",
  videoLabel = "Voir la présentation",
  videoUrl = "",
  image = HERO_IMAGE,
  imageAlt = "Le Coach Simon sur scène devant son audience",
  media = null,
  stats = SIMON_STATS,
}) {
  const ctx = useAcademyTheme();
  const palette = ctx.theme?.palette;
  const [videoOpen, setVideoOpen] = useState(false);
  const hasStats = Array.isArray(stats) && stats.length > 0;
  const intensity = media?.gradient ?? 0.85;

  const imgStyle = media
    ? {
        "--fx": `${Math.round(media.focal_x * 100)}%`,
        "--fy": `${Math.round(media.focal_y * 100)}%`,
        "--mfx": `${Math.round(media.mobile_focal_x * 100)}%`,
        "--mfy": `${Math.round(media.mobile_focal_y * 100)}%`,
        "--zoom": String(media.zoom ?? 1),
        filter: `brightness(${media.brightness ?? 1})`,
      }
    : undefined;

  return (
    <section id="accueil" className="relative min-h-[100svh] scroll-mt-24 overflow-hidden">
      <div className="absolute inset-0">
        {image ? (
          <>
            <img
              src={image}
              alt={imageAlt}
              className={`h-full w-full animate-slow-zoom object-cover ${media ? "academy-hero-img" : "object-[62%_center]"}`}
              style={imgStyle}
            />
            {palette ? (
              <>
                <div
                  className="absolute inset-0"
                  style={{
                    background: `linear-gradient(90deg, ${palette.deep} 0%, ${withAlpha(palette.deep, intensity)} 46%, ${withAlpha(palette.deep, 0.08)} 100%)`,
                  }}
                />
                <div
                  className="absolute inset-0"
                  style={{
                    background: `linear-gradient(to top, ${palette.deep} 0%, transparent 45%, ${withAlpha(palette.deep, 0.55)} 100%)`,
                  }}
                />
              </>
            ) : (
              <>
                <div className="absolute inset-0 bg-gradient-to-r from-forest-950 via-forest-950/85 to-forest-950/10" />
                <div className="absolute inset-0 bg-gradient-to-t from-forest-950 via-transparent to-forest-950/60" />
              </>
            )}
            <div className="absolute inset-0 vignette" />
          </>
        ) : (
          <div className="absolute inset-0 bg-academy-bg">
            <div
              className="absolute inset-0"
              style={{
                background: palette
                  ? `radial-gradient(120% 95% at 80% 18%, ${withAlpha(palette.accent, palette.isLight ? 0.22 : 0.32)} 0%, transparent 58%), radial-gradient(90% 80% at 8% 92%, ${withAlpha(palette.surface, palette.isLight ? 0.9 : 0.75)} 0%, transparent 68%)`
                  : undefined,
              }}
            />
            <div className="absolute inset-0 grain opacity-60" />
          </div>
        )}
      </div>

      <div
        className={`relative mx-auto flex min-h-[100svh] max-w-[1240px] flex-col justify-center px-5 pt-32 sm:px-8 ${
          hasStats ? "pb-28" : "pb-20"
        }`}
      >
        <motion.p
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease }}
          className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.34em] text-academy-accent/85"
        >
          <span className="h-px w-10 bg-academy-accent/50" />
          {eyebrow}
        </motion.p>

        <motion.h1
          initial={{ opacity: 0, y: 26 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.95, delay: 0.1, ease }}
          className="mt-7 max-w-3xl text-balance font-display text-[clamp(2.9rem,7.4vw,5.6rem)] font-medium leading-[0.98] tracking-[-0.02em] text-academy-fg"
        >
          {title}
          {accent && (
            <>
              <br />
              <span className="italic text-academy-accent">{accent}</span>
            </>
          )}
        </motion.h1>

        {subtitle && (
          <motion.p
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.22, ease }}
            className="mt-8 max-w-xl text-pretty text-[15px] leading-[1.75] text-academy-muted/80 sm:text-base"
          >
            {subtitle}
          </motion.p>
        )}

        <motion.div
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.34, ease }}
          className="mt-10 flex flex-wrap items-center gap-3"
        >
          <AcademyLink
            kind={primaryKind}
            className="group inline-flex items-center gap-2.5 rounded-full bg-academy-accent px-7 py-4 text-sm font-semibold text-academy-deep transition-all hover:bg-academy-accentSoft hover:shadow-[0_18px_50px_-18px_rgba(241,198,127,0.85)]"
          >
            {primaryLabel}
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </AcademyLink>

          {secondaryLabel && (
            <AcademyLink
              kind={secondaryKind}
              className="inline-flex items-center gap-2.5 rounded-full border border-academy-fg/20 bg-academy-fg/5 px-6 py-4 text-sm font-medium text-academy-fg backdrop-blur transition-colors hover:border-academy-accent/40 hover:bg-academy-fg/10"
            >
              <Ticket className="h-4 w-4 text-academy-accent" />
              {secondaryLabel}
            </AcademyLink>
          )}

          {videoUrl ? (
            <button
              type="button"
              onClick={() => setVideoOpen(true)}
              className="inline-flex items-center gap-2.5 rounded-full px-5 py-4 text-sm font-medium text-academy-muted/80 transition-colors hover:text-academy-fg"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full border border-academy-fg/20">
                <Play className="h-3.5 w-3.5 fill-current" />
              </span>
              {videoLabel}
            </button>
          ) : ctx.isDefault ? (
            <AcademyLink
              kind="apropos"
              className="inline-flex items-center gap-2.5 rounded-full px-5 py-4 text-sm font-medium text-academy-muted/80 transition-colors hover:text-academy-fg"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full border border-academy-fg/20">
                <Play className="h-3.5 w-3.5 fill-current" />
              </span>
              {videoLabel}
            </AcademyLink>
          ) : null}
        </motion.div>
      </div>

      {hasStats && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1, delay: 0.8 }}
          className="absolute inset-x-0 bottom-0 border-t border-academy-fg/10 bg-academy-deep/40 backdrop-blur-md"
        >
          <div className="mx-auto grid max-w-[1240px] grid-cols-2 divide-x divide-academy-fg/10 px-5 sm:px-8 md:grid-cols-4">
            {stats.map(([value, label]) => (
              <div key={label} className="px-2 py-5 md:px-6 md:py-6">
                <p className="font-data text-xl font-semibold text-academy-accent md:text-2xl">{value}</p>
                <p className="mt-1 text-[11px] uppercase tracking-[0.18em] text-academy-muted/60">{label}</p>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {videoOpen && videoUrl && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/85 p-4" onClick={() => setVideoOpen(false)}>
          <div className="relative w-full max-w-4xl" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setVideoOpen(false)}
              aria-label="Fermer la présentation"
              className="absolute -top-11 right-0 flex items-center gap-1.5 rounded-full border border-white/20 px-3 py-1.5 text-[12px] text-white"
            >
              <X className="h-3.5 w-3.5" /> Fermer
            </button>
            <video src={videoUrl} controls autoPlay playsInline className="w-full rounded-2xl bg-black shadow-2xl" />
          </div>
        </div>
      )}
    </section>
  );
}
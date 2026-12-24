import { Quote, ArrowUpRight } from "lucide-react";
import Reveal from "@/components/site/Reveal";
import { AcademyLink, useAcademyTheme } from "@/components/academy/AcademyThemeContext";
import { COACH_IMAGE } from "@/lib/sampleContent";

const SIMON_STATS = [
  ["10+ ans", "de mentorat"],
  ["11 900+", "membres de la communauté"],
  ["50+", "pays atteints"],
];

const SIMON_BIO =
  "Mentor, écrivain et conférencier, le Coach Simon Ouédraogo accompagne depuis plus de dix ans des femmes et des hommes vers un succès responsable. Sa démarche, ancrée dans la psychologie appliquée et la métaphysique, exige discipline, lecture et auto-éducation.";

// Mise en avant du coach / responsable. Valeurs par défaut : contenu réel de
// Simon Academy. Une autre académie transmet son propre coach.
export default function CoachSpotlight({
  eyebrow = "Le coach",
  title = "Simon Ouédraogo,",
  accent = "artisan de potentiels.",
  bio = SIMON_BIO,
  quote = "« All is in your mind. Tout est dans votre esprit. »",
  photo = COACH_IMAGE,
  photoAlt = "Portrait du Coach Simon",
  media = null,
  stats = SIMON_STATS,
  ctaLabel = "Découvrir son parcours",
  ctaKind = "apropos",
}) {
  const { isDefault } = useAcademyTheme();
  const hasPhoto = Boolean(photo);
  const hasStats = Array.isArray(stats) && stats.length > 0;

  const imgStyle = media
    ? {
        objectPosition: `${Math.round(media.focal_x * 100)}% ${Math.round(media.focal_y * 100)}%`,
        filter: `brightness(${media.brightness ?? 1})`,
        scale: String(media.zoom ?? 1),
      }
    : undefined;

  return (
    <Reveal>
      <div className={hasPhoto ? "grid items-center gap-12 lg:grid-cols-[0.85fr_1.15fr]" : "grid items-center gap-10"}>
        {hasPhoto && (
          <div className="relative">
            <div className="absolute -inset-3 rounded-3xl border border-academy-accent/15" />
            <div className="relative overflow-hidden rounded-2xl bg-academy-surface">
              {photo === COACH_IMAGE ? (
                <img src={photo} alt={photoAlt} className="w-full object-cover" />
              ) : (
                <img
                  src={photo}
                  alt={photoAlt}
                  className="aspect-[4/5] w-full object-cover"
                  style={imgStyle}
                />
              )}
              <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-academy-deep to-transparent" />
            </div>
          </div>
        )}

        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.32em] text-academy-accent/85">{eyebrow}</p>
          <h2 className="mt-4 text-balance font-display text-[clamp(1.9rem,4vw,3rem)] leading-[1.08] text-academy-fg">
            {title}
            {accent && (
              <>
                <br />
                <span className="italic text-academy-accent">{accent}</span>
              </>
            )}
          </h2>
          {bio && (
            <p className="mt-6 max-w-xl whitespace-pre-line text-[15px] leading-[1.8] text-academy-muted/75">{bio}</p>
          )}

          {hasStats && (
            <div className="mt-8 grid grid-cols-2 gap-5 sm:grid-cols-3">
              {stats.map(([v, l]) => (
                <div key={l} className="border-l border-academy-accent/25 pl-4">
                  <p className="font-data text-lg font-semibold text-academy-fg">{v}</p>
                  <p className="mt-0.5 text-[11px] uppercase tracking-[0.12em] text-academy-muted/50">{l}</p>
                </div>
              ))}
            </div>
          )}

          {quote && (
            <div className="mt-9 flex items-center gap-4 rounded-2xl border border-academy-fg/10 bg-academy-fg/[0.03] p-5">
              <Quote className="h-7 w-7 shrink-0 text-academy-accent/60" />
              <p className="text-[13.5px] italic leading-relaxed text-academy-muted/80">{quote}</p>
            </div>
          )}

          {isDefault && ctaLabel && (
            <AcademyLink kind={ctaKind} className="group mt-8 inline-flex items-center gap-2 text-sm font-semibold text-academy-accent">
              {ctaLabel}
              <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </AcademyLink>
          )}
        </div>
      </div>
    </Reveal>
  );
}
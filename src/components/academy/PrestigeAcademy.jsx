import { useEffect } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { ArrowRight, Mail, Phone } from "lucide-react";
import { AcademyLink, AcademyThemeProvider } from "@/components/academy/AcademyThemeContext";
import { homeCopy, normalizeAcademyTheme } from "@/lib/academyTheme";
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
import { AUDIENCES } from "@/lib/sampleContent";

// Modèle graphique « Prestige » : même composition, mêmes composants et mêmes
// animations que la page d'accueil d'origine de Simon Academy, alimentés par
// les seuls contenus de l'académie consultée.
export default function PrestigeAcademy({ data, embedded = false }) {
  const theme = normalizeAcademyTheme(data.academy);
  const isDefault = data.academy.slug === "simon-academy";
  const { academy, courses = [], events = [], books = [], podcasts = [] } = data;
  const coach = Boolean(academy.coach_name || academy.coach_photo_url || academy.coach_biography);
  const nav = isDefault
    ? null
    : [
        { label: "Accueil", kind: "home" },
        ...(courses.length ? [{ label: "Formations", kind: "formations" }] : []),
        ...(events.length ? [{ label: "Conférences", kind: "conferences" }] : []),
        ...(books.length || podcasts.length ? [{ label: "Bibliothèque", kind: "bibliotheque" }] : []),
        ...(coach ? [{ label: "Le coach", kind: "apropos" }] : []),
      ];
  return (
    <AcademyThemeProvider
      academy={academy}
      theme={theme}
      nav={nav}
      brand={{ name: academy.name, logo: theme.media.logo.url }}
      embedded={embedded}
    >
      <PrestigeBody data={data} theme={theme} isDefault={isDefault} embedded={embedded} />
    </AcademyThemeProvider>
  );
}

function PrestigeBody({ data, theme, isDefault, embedded }) {
  const { academy, courses = [], events = [], books = [], podcasts = [], paths = [] } = data;
  const hash = useRouterState({ select: (s) => s.location.hash });
  const copy = homeCopy(academy, isDefault);
  const coach = Boolean(academy.coach_name || academy.coach_photo_url || academy.coach_biography);
  const nextEvent = events[0] ?? null;

  // Défilement doux vers l'ancre demandée (liens internes de la vitrine).
  useEffect(() => {
    if (embedded || !hash) return;
    const id = decodeURIComponent(String(hash).replace(/^#/, ""));
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [hash, embedded]);

  // Statistiques réelles uniquement (aucun chiffre inventé).
  const heroStats = isDefault
    ? undefined
    : [
        ...(courses.length ? [[String(courses.length), courses.length > 1 ? "formations publiées" : "formation publiée"]] : []),
        ...(events.length ? [[String(events.length), events.length > 1 ? "rendez-vous programmés" : "rendez-vous programmé"]] : []),
        ...(books.length + podcasts.length
          ? [[String(books.length + podcasts.length), "ressources disponibles"]]
          : []),
        ...(paths.length ? [[String(paths.length), paths.length > 1 ? "parcours guidés" : "parcours guidé"]] : []),
      ];

  const hero = {
    eyebrow: theme.hero.eyebrow || copy.hero.eyebrow,
    title: theme.hero.title || copy.hero.title,
    accent: theme.hero.accent || copy.hero.accent,
    subtitle: theme.hero.subtitle || copy.hero.subtitle,
    primary_label:
      theme.hero.primary_label || copy.hero.primary_label || (courses.length ? "Découvrir les formations" : "Nous contacter"),
    primary_kind: isDefault ? "rejoindre" : courses.length ? "formations" : "rejoindre",
    secondary_label:
      theme.hero.secondary_label || copy.hero.secondary_label || (events.length ? "Découvrir les conférences" : ""),
    secondary_kind: "conferences",
    video_label: copy.hero.video_label,
    video_url: theme.hero.video_url,
  };

  const cover = theme.media.cover;
  const coachMedia = theme.media.coach;

  const sectionRenderers = {
    courses: () =>
      courses.length ? (
        <section key="courses" id="formations" className="mx-auto max-w-[1240px] scroll-mt-24 px-5 py-20 sm:px-8 sm:py-28">
          <SectionHeading
            eyebrow={copy.courses.eyebrow}
            title={copy.courses.title}
            accent={copy.courses.accent}
            description={copy.courses.description}
            action={
              <AcademyLink kind="formations" className="group inline-flex items-center gap-2 text-sm font-semibold text-academy-accent">
                {copy.courses.cta}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </AcademyLink>
            }
          />
          <div className="mt-12">
            <Rail>
              {courses.slice(0, 8).map((course) => (
                <CourseCard key={course.id} course={course} />
              ))}
            </Rail>
          </div>
        </section>
      ) : null,

    event: () =>
      nextEvent ? (
        <section key="event" id="evenements" className="mx-auto max-w-[1240px] scroll-mt-24 px-5 pb-20 sm:px-8 sm:pb-28">
          <NextEvent event={nextEvent} eyebrow={isDefault ? "Prochaine conférence" : "Prochain rendez-vous"} />
        </section>
      ) : null,

    coach: () =>
      coach ? (
        <section key="coach" id="coach" className="mx-auto max-w-[1240px] scroll-mt-24 px-5 pb-20 sm:px-8 sm:pb-28">
          {isDefault ? (
            <CoachSpotlight />
          ) : (
            <CoachSpotlight
              eyebrow={copy.coach.eyebrow}
              title={copy.coach.title || `${academy.coach_name || academy.name},`}
              accent={copy.coach.accent}
              bio={academy.coach_biography || ""}
              quote=""
              photo={coachMedia.url}
              photoAlt={coachMedia.alt || academy.coach_name || academy.name}
              media={coachMedia}
              stats={[]}
              ctaLabel=""
            />
          )}
        </section>
      ) : null,

    audience: () =>
      isDefault ? (
        <section key="audience" id="public" className="scroll-mt-24 border-y border-academy-fg/10 bg-academy-deep/40">
          <div className="mx-auto max-w-[1240px] px-5 py-20 sm:px-8 sm:py-24">
            <SectionHeading
              eyebrow={copy.audience.eyebrow}
              title={copy.audience.title}
              accent={copy.audience.accent}
              description={copy.audience.description}
            />
            <div className="mt-12">
              <AudienceSection items={AUDIENCES} />
              <AudienceCta />
            </div>
          </div>
        </section>
      ) : null,

    library: () =>
      books.length ? (
        <section key="library" id="bibliotheque" className="mx-auto max-w-[1240px] scroll-mt-24 px-5 py-20 sm:px-8 sm:py-28">
          <SectionHeading
            eyebrow={copy.library.eyebrow}
            title={copy.library.title}
            accent={copy.library.accent}
            action={
              <AcademyLink kind="bibliotheque" className="inline-flex items-center gap-2 text-sm font-semibold text-academy-accent">
                {copy.library.cta} <ArrowRight className="h-4 w-4" />
              </AcademyLink>
            }
          />
          <div className="mt-12">
            <MediaRail items={books} />
          </div>
        </section>
      ) : null,

    podcasts: () =>
      podcasts.length ? (
        <section key="podcasts" id="podcasts" className="mx-auto max-w-[1240px] scroll-mt-24 px-5 pb-20 sm:px-8 sm:pb-28">
          <SectionHeading
            eyebrow={copy.podcasts.eyebrow}
            title={copy.podcasts.title}
            accent={copy.podcasts.accent}
            action={
              <AcademyLink kind="podcasts" className="inline-flex items-center gap-2 text-sm font-semibold text-academy-accent">
                {copy.podcasts.cta} <ArrowRight className="h-4 w-4" />
              </AcademyLink>
            }
          />
          <div className="mt-12">
            <MediaRail items={podcasts} />
          </div>
        </section>
      ) : null,

    paths: () =>
      paths.length ? (
        <section key="paths" id="parcours" className="mx-auto max-w-[1240px] scroll-mt-24 px-5 pb-20 sm:px-8 sm:pb-28">
          <SectionHeading
            eyebrow={copy.paths.eyebrow}
            title={copy.paths.title}
            accent={copy.paths.accent}
            description={copy.paths.description}
          />
          <div className="mt-12">
            <PathsSection paths={paths.slice(0, 3)} />
          </div>
        </section>
      ) : null,

    faq: () =>
      isDefault ? (
        <section key="faq" id="faq" className="mx-auto max-w-[1240px] scroll-mt-24 px-5 pb-20 sm:px-8 sm:pb-28">
          <FaqSection eyebrow={copy.faq.eyebrow} title={copy.faq.title} accent={copy.faq.accent} />
        </section>
      ) : null,

    cta: () => (
      <section key="cta" id="rejoindre" className="scroll-mt-24 border-t border-academy-fg/10 bg-academy-deep">
        <div className="mx-auto max-w-[1240px] px-5 py-20 text-center sm:px-8 sm:py-24">
          <Reveal>
            <h2 className="mx-auto max-w-2xl text-balance font-display text-[clamp(2rem,4.6vw,3.4rem)] leading-[1.08] text-academy-fg">
              {copy.cta.title} <span className="italic text-academy-accent">{copy.cta.accent}</span>
            </h2>
            {copy.cta.description && (
              <p className="mx-auto mt-6 max-w-md text-[14.5px] leading-relaxed text-academy-muted/65">
                {copy.cta.description}
              </p>
            )}
            {isDefault ? (
              <div className="mt-9 flex flex-wrap justify-center gap-3">
                <Link
                  to="/rejoindre"
                  className="rounded-full bg-academy-accent px-7 py-4 text-sm font-semibold text-academy-deep transition-colors hover:bg-academy-accentSoft"
                >
                  {copy.cta.primary_label}
                </Link>
                <Link
                  to="/demo"
                  className="rounded-full border border-academy-fg/20 px-7 py-4 text-sm font-medium text-academy-fg transition-colors hover:border-academy-accent/40"
                >
                  {copy.cta.secondary_label}
                </Link>
              </div>
            ) : (
              <div className="mt-9 flex flex-wrap justify-center gap-3">
                {academy.contact_email && (
                  <a
                    href={`mailto:${academy.contact_email}`}
                    className="inline-flex items-center gap-2.5 rounded-full bg-academy-accent px-7 py-4 text-sm font-semibold text-academy-deep transition-colors hover:bg-academy-accentSoft"
                  >
                    <Mail className="h-4 w-4" />
                    {copy.cta.primary_label}
                  </a>
                )}
                {academy.contact_phone && (
                  <a
                    href={`tel:${String(academy.contact_phone).replace(/\s+/g, "")}`}
                    className="inline-flex items-center gap-2.5 rounded-full border border-academy-fg/20 px-7 py-4 text-sm font-medium text-academy-fg transition-colors hover:border-academy-accent/40"
                  >
                    <Phone className="h-4 w-4 text-academy-accent" />
                    {academy.contact_phone}
                  </a>
                )}
                {!academy.contact_email && !academy.contact_phone && (
                  <span className="rounded-full border border-academy-fg/20 px-7 py-4 text-sm text-academy-muted/70">
                    Contact bientôt disponible
                  </span>
                )}
              </div>
            )}
          </Reveal>
        </div>
      </section>
    ),
  };

  const visibleSections = theme.sections.filter((s) => s.visible && s.key !== "hero");

  return (
    <div className="min-h-screen bg-academy-bg font-body text-academy-fg">
      <SiteHeader />
      <main>
        <Hero
          eyebrow={hero.eyebrow}
          title={hero.title}
          accent={hero.accent}
          subtitle={hero.subtitle}
          primaryLabel={hero.primary_label}
          primaryKind={hero.primary_kind}
          secondaryLabel={hero.secondary_label}
          secondaryKind={hero.secondary_kind}
          videoLabel={hero.video_label}
          videoUrl={hero.video_url}
          image={cover.url}
          imageAlt={cover.alt || academy.name}
          media={cover}
          stats={heroStats}
        />
        {visibleSections.map((s) => sectionRenderers[s.key]?.())}
      </main>
      <SiteFooter />
    </div>
  );
}
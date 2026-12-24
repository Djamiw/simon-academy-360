import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, BookOpen, Radio, Sparkles, Target, Clock, Flame, Pencil } from "lucide-react";
import { greeting, fcfa, shortDate } from "@/lib/format";
import { Image } from "@/components/ui/image";
import ProfileEditor from "@/components/student/ProfileEditor";

const QUICK = [
  { label: "Continuer mon apprentissage", icon: BookOpen, to: "learn", anchor: "parcours" },
  { label: "Parler à mon mentor IA", icon: Sparkles, to: "mentor", anchor: "mentor" },
  { label: "Participer à un live", icon: Radio, to: "live" },
  { label: "Réaliser mon défi du jour", icon: Target, to: "transform", anchor: "transformation" },
];

const scrollToId = (id) => {
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
};

export default function StudentHome({ data, demo = false }) {
  const [hello, setHello] = useState("Bonjour");
  const [editing, setEditing] = useState(false);
  useEffect(() => setHello(greeting()), []);

  const { profile, current, recommendations, events, stats, goals } = data;
  const firstName = (profile?.full_name ?? "").split(" ")[0];
  const resumeTo = `/apprentissage/${current?.course_id}`;
  const mentorTo = "/mentor";
  const transformTo = "/transformation";
  const event = events?.[0];

  return (
    <div className="mx-auto max-w-[1180px] px-4 pt-8 sm:px-8 sm:pt-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-gold/70">
            {new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })}
          </p>
          <h1 className="mt-2 flex items-center gap-3 font-display text-[clamp(1.8rem,4vw,2.6rem)] leading-tight text-ivory">
            {profile?.avatarUrl && (
              <img
                src={profile.avatarUrl}
                alt=""
                className="h-11 w-11 shrink-0 rounded-full object-cover ring-1 ring-gold/40"
              />
            )}
            {hello} {firstName},
          </h1>
          <p className="mt-2 max-w-lg text-[14px] leading-relaxed text-mist/60">
            Chaque petite action vous rapproche de votre objectif. Aujourd'hui, consacrez{" "}
            {profile?.daily_minutes ?? 20} minutes à votre transformation.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {!demo && (
            <button
              onClick={() => setEditing(true)}
              className="flex items-center gap-1.5 rounded-full border border-white/15 px-3.5 py-2 text-[11.5px] text-mist/60 transition-colors hover:border-gold/40 hover:text-ivory"
            >
              <Pencil className="h-3 w-3" /> Modifier mon profil
            </button>
          )}
          <div className="rounded-2xl border border-white/10 bg-forest-900/70 px-4 py-3">
            <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.14em] text-mist/45">
              <Flame className="h-3 w-3 text-gold" /> Série
            </p>
            <p className="mt-1 font-data text-lg font-semibold text-ivory">{stats?.streak ?? 0} jours</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-forest-900/70 px-4 py-3">
            <p className="text-[10px] uppercase tracking-[0.14em] text-mist/45">Points XP</p>
            <p className="mt-1 font-data text-lg font-semibold text-gold">{stats?.xp ?? 0}</p>
          </div>
        </div>
      </div>

      {current ? (
        <div className="relative mt-8 overflow-hidden rounded-3xl border border-white/10">
          <Image src={current.cover_url} alt={current.course_title} className="absolute inset-0 h-full w-full" />
          <div className="absolute inset-0 bg-gradient-to-r from-forest-950 via-forest-950/90 to-forest-950/30" />
          <div className="relative p-6 sm:p-9">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.26em] text-gold/80">
              Votre formation en cours
            </p>
            <h2 className="mt-3 max-w-md font-display text-[clamp(1.35rem,3vw,2rem)] leading-snug text-ivory">
              {current.course_title}
            </h2>
            <div className="mt-6 max-w-md">
              <div className="flex items-center justify-between text-[11.5px] text-mist/60">
                <span>
                  {current.lessons_done ?? 0} / {current.lessons_total ?? 0} leçons
                </span>
                <span className="font-data font-semibold text-gold">{current.progress_percent ?? 0} %</span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full bg-gold transition-all duration-700"
                  style={{ width: `${current.progress_percent ?? 0}%` }}
                />
              </div>
              <p className="mt-2.5 flex items-center gap-1.5 text-[11.5px] text-mist/50">
                <Clock className="h-3.5 w-3.5" />
                {Math.floor((current.minutes_left ?? 0) / 60)} h {(current.minutes_left ?? 0) % 60} restantes
              </p>
            </div>
            <Link
              to={resumeTo}
              className="group mt-6 inline-flex items-center gap-2 rounded-full bg-gold px-6 py-3 text-[13px] font-semibold text-forest-950 transition-colors hover:bg-gold-soft"
            >
              Reprendre ma formation
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
        </div>
      ) : (
        <div className="mt-8 rounded-3xl border border-dashed border-white/15 p-10 text-center">
          <p className="font-display text-xl text-ivory">Votre parcours commence ici</p>
          <p className="mt-2 text-[13px] text-mist/55">Choisissez une formation pour démarrer votre transformation.</p>
          <Link to="/formations" className="mt-5 inline-block rounded-full bg-gold px-6 py-3 text-[13px] font-semibold text-forest-950">
            Explorer le catalogue
          </Link>
        </div>
      )}

      <h3 className="mt-10 font-display text-lg text-ivory">Que souhaitez-vous accomplir aujourd'hui ?</h3>
      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {QUICK.map((action) => {
          const Icon = action.icon;
          const to =
            action.to === "learn" ? resumeTo : action.to === "mentor" ? mentorTo : action.to === "transform" ? transformTo : "/live";
          const cardClass =
            "group flex flex-col gap-3 rounded-2xl border border-white/10 bg-forest-900/50 p-4 text-left transition-all hover:-translate-y-0.5 hover:border-gold/30 hover:bg-forest-800/60";
          if (demo && action.anchor) {
            return (
              <button key={action.label} onClick={() => scrollToId(action.anchor)} className={cardClass}>
                <Icon className="h-5 w-5 text-gold/80" strokeWidth={1.7} />
                <span className="text-[12.5px] font-medium leading-snug text-ivory">{action.label}</span>
              </button>
            );
          }
          return (
            <Link key={action.label} to={to} className={cardClass}>
              <Icon className="h-5 w-5 text-gold/80" strokeWidth={1.7} />
              <span className="text-[12.5px] font-medium leading-snug text-ivory">{action.label}</span>
            </Link>
          );
        })}
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-[1.35fr_1fr]">
        <div>
          <div className="flex items-end justify-between">
            <h3 className="font-display text-lg text-ivory">Recommandé pour vous</h3>
            <Link to="/formations" className="text-[11.5px] font-semibold text-gold">
              Tout voir
            </Link>
          </div>
          <div className="mt-4 space-y-3">
            {(recommendations ?? []).slice(0, 4).map((course) => (
              <Link
                key={course.id}
                to="/formations/$courseId"
                params={{ courseId: course.slug || course.id }}
                className="group flex items-center gap-4 rounded-2xl border border-white/10 bg-forest-900/40 p-3 transition-colors hover:border-gold/25"
              >
                <div className="h-16 w-24 shrink-0 overflow-hidden rounded-xl">
                  <Image src={course.cover_url} alt={course.title} className="h-full w-full" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] uppercase tracking-[0.14em] text-gold/60">{course.category}</p>
                  <p className="mt-1 truncate font-display text-[14.5px] text-ivory">{course.title}</p>
                  <p className="mt-1 text-[11px] text-mist/45">
                    {course.is_free ? "Accès libre" : fcfa(course.price_fcfa)} · {course.duration_hours} h
                  </p>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-mist/30 transition-transform group-hover:translate-x-1 group-hover:text-gold" />
              </Link>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-gold/25 bg-gradient-to-br from-gold/[0.12] to-transparent p-5">
            <p className="flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.2em] text-gold">
              <Sparkles className="h-3.5 w-3.5" /> Mon mentor IA
            </p>
            <p className="mt-3 text-[13.5px] leading-relaxed text-mist/75">
              « {firstName}, votre prochaine étape est de finaliser votre offre. Voulez-vous que je vous
              prépare un plan de 7 jours ? »
            </p>
            {demo ? (
              <button
                onClick={() => scrollToId("mentor")}
                className="mt-4 inline-flex items-center gap-2 rounded-full border border-gold/40 px-4 py-2 text-[12px] font-semibold text-gold transition-colors hover:bg-gold hover:text-forest-950"
              >
                Discuter maintenant <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <Link
                to={mentorTo}
                className="mt-4 inline-flex items-center gap-2 rounded-full border border-gold/40 px-4 py-2 text-[12px] font-semibold text-gold transition-colors hover:bg-gold hover:text-forest-950"
              >
                Discuter maintenant <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>

          {event && (
            <Link
              to="/conferences"
              className="block overflow-hidden rounded-2xl border border-white/10 bg-forest-900/50 transition-colors hover:border-gold/25"
            >
              <div className="relative h-24">
                <Image src={event.poster_url} alt={event.title} className="h-full w-full" />
                <div className="absolute inset-0 bg-gradient-to-t from-forest-900 to-transparent" />
              </div>
              <div className="p-4">
                <p className="text-[10px] uppercase tracking-[0.18em] text-gold/70">Prochaine conférence</p>
                <p className="mt-1.5 font-display text-[14px] leading-snug text-ivory">{event.title}</p>
                <p className="mt-1 text-[11px] text-mist/45">{shortDate(event.date)} · {event.city}</p>
              </div>
            </Link>
          )}

          <div className="rounded-2xl border border-white/10 bg-forest-900/50 p-5">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-mist/45">Mes objectifs</p>
            <div className="mt-3 space-y-3">
              {(goals ?? []).slice(0, 3).map((goal) => (
                <div key={goal.id}>
                  <div className="flex items-center justify-between text-[11.5px]">
                    <span className="truncate pr-2 text-mist/70">{goal.title}</span>
                    <span className="font-data text-gold">{goal.progress}%</span>
                  </div>
                  <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-white/10">
                    <div className="h-full rounded-full bg-gold/80" style={{ width: `${goal.progress}%` }} />
                  </div>
                </div>
              ))}
            </div>
            {demo ? (
              <button onClick={() => scrollToId("transformation")} className="mt-4 inline-block text-[11.5px] font-semibold text-gold">
                Ouvrir ma transformation
              </button>
            ) : (
              <Link to={transformTo} className="mt-4 inline-block text-[11.5px] font-semibold text-gold">
                Ouvrir ma transformation
              </Link>
            )}
          </div>
        </div>
      </div>
      {editing && !demo && <ProfileEditor profile={profile} onClose={() => setEditing(false)} />}
    </div>
  );
}
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Home,
  Route as RouteIcon,
  Sparkles,
  TrendingUp,
  Library,
  Award,
  Headphones,
  Ticket,
  Users,
  User,
  ArrowRight,
  Check,
} from "lucide-react";
import AppShell from "@/components/app/AppShell";
import StudentHome from "@/components/student/StudentHome";
import MediaRail from "@/components/home/MediaRail";
import { DEMO_STUDENT_SPACE } from "@/lib/demoData";
import { MEDIA_BOOKS, MEDIA_PODCASTS } from "@/lib/sampleContent";
import { shortDate } from "@/lib/format";

export const Route = createFileRoute("/demo/etudiant")({
  ssr: false,
  component: DemoStudent,
  head: () => ({ meta: [{ title: "Espace étudiant — démonstration" }] }),
});

const scrollTo = (id) => {
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
};

const NAV = [
  { label: "Mon accueil", icon: Home, anchor: true, onClick: () => scrollTo("accueil"), exact: true },
  { label: "Mon parcours", icon: RouteIcon, anchor: true, onClick: () => scrollTo("parcours") },
  { label: "Mon mentor IA", icon: Sparkles, anchor: true, onClick: () => scrollTo("mentor") },
  { label: "Ma transformation", icon: TrendingUp, anchor: true, onClick: () => scrollTo("transformation") },
  { label: "Ma bibliothèque", icon: Library, anchor: true, onClick: () => scrollTo("bibliotheque"), short: "Bibliothèque" },
  { label: "Mes podcasts", icon: Headphones, anchor: true, onClick: () => scrollTo("bibliotheque") },
  { label: "Mes conférences", icon: Ticket, anchor: true, onClick: () => scrollTo("conferences") },
  { label: "Mes certificats", icon: Award, anchor: true, onClick: () => scrollTo("certificats") },
  { label: "Ma communauté", icon: Users, anchor: true, onClick: () => scrollTo("conferences") },
  { label: "Mon profil", icon: User, anchor: true, onClick: () => scrollTo("accueil") },
];

function DemoStudent() {
  const data = DEMO_STUDENT_SPACE;

  return (
    <AppShell nav={NAV} demo accentLabel="Démo" user={{ name: data.profile.full_name, role: "Étudiante · Entrepreneuriat" }}>
      <div id="accueil">
        <StudentHome data={data} demo />
      </div>

      <section id="parcours" className="mx-auto mt-12 max-w-[1180px] px-4 sm:px-8">
        <h2 className="font-display text-xl text-ivory">Mon parcours</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.enrollments.map((e) => (
            <div key={e.id} className="rounded-2xl border border-white/10 bg-forest-900/50 p-4">
              <p className="text-[10px] uppercase tracking-[0.14em] text-gold/60">{e.status}</p>
              <p className="mt-1.5 font-display text-[14px] leading-snug text-ivory">{e.course_title}</p>
              <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/10">
                <div className="h-full rounded-full bg-gold" style={{ width: `${e.progress_percent}%` }} />
              </div>
              <p className="mt-1.5 text-right font-data text-[10.5px] text-mist/45">{e.progress_percent} %</p>
            </div>
          ))}
        </div>
      </section>

      <section id="mentor" className="mx-auto mt-12 max-w-[1180px] px-4 sm:px-8">
        <h2 className="font-display text-xl text-ivory">Mon mentor IA</h2>
        <div className="mt-4 grid gap-4 lg:grid-cols-[1.3fr_1fr]">
          <div className="rounded-2xl border border-white/10 bg-forest-900/50 p-5">
            <div className="space-y-3">
              <div className="ml-auto max-w-[80%] rounded-2xl rounded-br-sm bg-gold/15 px-4 py-2.5 text-[12.5px] text-ivory">
                Je ne sais pas par où commencer pour trouver mes premiers clients.
              </div>
              <div className="max-w-[88%] rounded-2xl rounded-bl-sm bg-forest-950/70 px-4 py-3 text-[12.5px] leading-relaxed text-mist/75">
                Djamilatou, vous avez déjà une compétence : la création de sites pour des
                commerçants. Cette semaine, listez 10 boutiques de votre quartier et proposez-leur une
                page vitrine simple. Objectif : 2 rendez-vous avant dimanche.
              </div>
              <div className="ml-auto max-w-[80%] rounded-2xl rounded-br-sm bg-gold/15 px-4 py-2.5 text-[12.5px] text-ivory">
                Prépare-moi un programme de 30 jours.
              </div>
              <div className="max-w-[88%] rounded-2xl rounded-bl-sm bg-forest-950/70 px-4 py-3 text-[12.5px] leading-relaxed text-mist/75">
                Jour 1-7 : offre et prix. Jour 8-14 : prospection terrain. Jour 15-21 : première
                livraison. Jour 22-30 : témoignages et deuxième vague de prospects.
              </div>
            </div>
            <p className="mt-4 border-t border-white/10 pt-3 text-[10px] uppercase tracking-[0.16em] text-gold/50">
              Aperçu de conversation — le mentor IA réel répond à vos questions
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-forest-900/50 p-5">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-mist/45">Suggestions</p>
            <div className="mt-3 space-y-2">
              {[
                "Explique-moi ce chapitre",
                "Prépare-moi un programme de 30 jours",
                "Évalue mes connaissances",
                "Donne-moi un exercice pratique",
                "Aide-moi à rester motivé",
              ].map((s) => (
                <div key={s} className="rounded-lg border border-white/10 px-3 py-2 text-[12px] text-mist/60">
                  {s}
                </div>
              ))}
            </div>
            <Link
              to="/rejoindre"
              className="mt-4 inline-flex items-center gap-2 rounded-full border border-gold/40 px-4 py-2 text-[11.5px] font-semibold text-gold"
            >
              Essayer avec mon compte <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      <section id="transformation" className="mx-auto mt-12 max-w-[1180px] px-4 sm:px-8">
        <h2 className="font-display text-xl text-ivory">Ma transformation</h2>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-forest-900/50 p-5">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-gold/70">Mes objectifs</p>
            <div className="mt-3 space-y-3">
              {data.goals.map((g) => (
                <div key={g.id}>
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="text-mist/70">{g.title}</span>
                    <span className="font-data text-gold">{g.progress}%</span>
                  </div>
                  <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-white/10">
                    <div className="h-full rounded-full bg-gold/80" style={{ width: `${g.progress}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-forest-900/50 p-5">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-gold/70">Habitudes du jour</p>
            <div className="mt-3 space-y-2">
              {data.habits.map((h) => (
                <div key={h.id} className="flex items-center justify-between rounded-lg border border-white/10 px-3 py-2">
                  <span className="flex items-center gap-2 text-[12px] text-mist/70">
                    <Check className="h-3.5 w-3.5 text-emerald-400" /> {h.title}
                  </span>
                  <span className="font-data text-[11px] text-gold">{h.streak} j</span>
                </div>
              ))}
            </div>
            <p className="mt-3 text-[10.5px] text-mist/35">Défi 30 jours · jour 12 sur 30</p>
          </div>
        </div>
      </section>

      <section id="bibliotheque" className="mx-auto mt-12 max-w-[1180px] px-4 sm:px-8">
        <h2 className="font-display text-xl text-ivory">Ma bibliothèque & mes podcasts</h2>
        <div className="mt-4">
          <MediaRail items={[...MEDIA_BOOKS.slice(0, 3), ...MEDIA_PODCASTS.slice(0, 3)]} />
        </div>
      </section>

      <section id="conferences" className="mx-auto mt-12 max-w-[1180px] px-4 pb-4 sm:px-8">
        <h2 className="font-display text-xl text-ivory">Mes conférences</h2>
        <Link
          to="/conferences"
          className="mt-4 flex flex-col gap-3 rounded-2xl border border-white/10 bg-forest-900/50 p-5 sm:flex-row sm:items-center sm:justify-between"
        >
          <div>
            <p className="font-display text-[15px] text-ivory">{data.events[0].title}</p>
            <p className="mt-1 text-[11.5px] text-mist/50">
              {shortDate(data.events[0].date)} · {data.events[0].location}
            </p>
          </div>
          <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-emerald-300/80">
            Place confirmée · Standard
          </span>
        </Link>
      </section>

      <section id="certificats" className="mx-auto mt-10 max-w-[1180px] px-4 pb-6 sm:px-8">
        <h2 className="font-display text-xl text-ivory">Mes certificats</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {data.certificates.map((c) => (
            <div key={c.id} className="rounded-2xl border border-gold/25 bg-gold/[0.06] p-5">
              <Award className="h-5 w-5 text-gold" />
              <p className="mt-3 font-display text-[14.5px] text-ivory">{c.course_title}</p>
              <p className="mt-1 text-[11px] text-mist/45">Délivré le {shortDate(c.issued_date)} · {c.code}</p>
            </div>
          ))}
        </div>
      </section>
    </AppShell>
  );
}
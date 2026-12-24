import { createFileRoute } from "@tanstack/react-router";
import { Home, CalendarDays, ClipboardList, Users, BookOpen, CheckCircle2 } from "lucide-react";
import AppShell from "@/components/app/AppShell";
import StatCard from "@/components/app/StatCard";
import { DEMO_COLLABORATOR } from "@/lib/demoData";

export const Route = createFileRoute("/demo/collaborateur")({
  ssr: false,
  component: DemoCollaborator,
  head: () => ({ meta: [{ title: "Espace collaborateur — démonstration" }] }),
});

const scrollTo = (id) => {
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
};

const NAV = [
  { label: "Mon tableau de bord", icon: Home, anchor: true, onClick: () => scrollTo("tableau"), exact: true, short: "Tableau" },
  { label: "Emploi du temps", icon: CalendarDays, anchor: true, onClick: () => scrollTo("emploi-du-temps"), short: "Emploi du temps" },
  { label: "Mes promotions", icon: Users, anchor: true, onClick: () => scrollTo("promotions"), short: "Promotions" },
  { label: "Mes tâches", icon: ClipboardList, anchor: true, onClick: () => scrollTo("taches"), short: "Tâches" },
  { label: "Ressources", icon: BookOpen, to: "/bibliotheque", short: "Ressources" },
];

function DemoCollaborator() {
  const { profile, stats, schedule, tasks, cohorts } = DEMO_COLLABORATOR;

  return (
    <AppShell nav={NAV} demo accentLabel="Démo" user={{ name: profile.full_name, role: profile.role }}>
      <div id="tableau" className="mx-auto max-w-[1100px] px-4 pt-8 sm:px-8 sm:pt-10">
        <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-gold/70">Espace collaborateur</p>
        <h1 className="mt-2 font-display text-[clamp(1.7rem,3.6vw,2.4rem)] text-ivory">
          Bonjour {profile.full_name.split(" ")[0]},
        </h1>
        <p className="mt-2 text-[14px] text-mist/60">
          {stats.sessions_today} sessions aujourd'hui · {stats.pending_grading} copies à corriger.
        </p>

        <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard label="Promotions suivies" value={stats.cohorts} icon={Users} />
          <StatCard label="Étudiants" value={stats.students} icon={Users} tone="gold" />
          <StatCard label="Sessions aujourd'hui" value={stats.sessions_today} icon={CalendarDays} />
          <StatCard label="Copies à corriger" value={stats.pending_grading} icon={ClipboardList} />
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-[1.2fr_1fr]">
          <div id="emploi-du-temps" className="rounded-2xl border border-white/10 bg-forest-900/50 p-5">
            <h2 className="font-display text-[15px] text-ivory">Emploi du temps du jour</h2>
            <div className="mt-4 space-y-3">
              {schedule.map((s) => (
                <div key={s.id} className="rounded-xl border border-white/10 bg-forest-950/40 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-[12.5px] font-medium text-ivory">{s.title}</p>
                    <span className="shrink-0 font-data text-[10.5px] text-gold/70">{s.time}</span>
                  </div>
                  <p className="mt-1 text-[11px] text-mist/45">
                    {s.room} · {s.students} étudiants
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div id="taches" className="rounded-2xl border border-white/10 bg-forest-900/50 p-5">
            <h2 className="font-display text-[15px] text-ivory">Mes tâches</h2>
            <div className="mt-3 space-y-2.5">
              {tasks.map((t) => (
                <div key={t.id} className="flex items-start gap-3 border-b border-white/5 pb-2.5 last:border-0">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-mist/30" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[12.5px] text-ivory">{t.title}</p>
                    <p className="text-[10.5px] text-mist/40">{t.due} · {t.status}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div id="promotions" className="mt-4 rounded-2xl border border-white/10 bg-forest-900/50 p-5">
          <h2 className="font-display text-[15px] text-ivory">Mes promotions</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {cohorts.map((c) => (
              <div key={c.id} className="rounded-xl border border-white/10 bg-forest-950/40 p-4">
                <p className="text-[12.5px] font-medium text-ivory">{c.name}</p>
                <div className="mt-2 flex items-center justify-between text-[11px] text-mist/45">
                  <span>{c.students} étudiants</span>
                  <span className="font-data text-gold">{c.attendance} % présence</span>
                </div>
                <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full rounded-full bg-gold/80" style={{ width: `${c.attendance}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
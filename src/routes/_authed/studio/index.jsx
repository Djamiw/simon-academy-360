import { createFileRoute, Link } from "@tanstack/react-router";
import {
  BookOpen,
  Send,
  FileEdit,
  Users,
  TrendingUp,
  Award,
  LifeBuoy,
  PlusCircle,
  AlertTriangle,
  Sparkles,
} from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { getStudioOverview } from "@/lib/studio";
import StatCard from "@/components/app/StatCard";
import { fcfa, shortDate } from "@/lib/format";

export const Route = createFileRoute("/_authed/studio/")({
  loader: async () => getStudioOverview(),
  component: StudioOverview,
  head: () => ({ meta: [{ title: "Studio pédagogique — Vue d'ensemble" }] }),
});

function StudioOverview() {
  const { stats, series, topCourses, attention, revenue } = Route.useLoaderData();

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Formations" value={stats.courses_total} hint={`${stats.published} publiée(s)`} icon={BookOpen} tone="gold" />
        <StatCard label="Publiées" value={stats.published} hint={`${stats.drafts} en brouillon`} icon={Send} />
        <StatCard label="Apprenants inscrits" value={stats.learners} hint={`${stats.enrollments} inscription(s)`} icon={Users} />
        <StatCard label="Certificats délivrés" value={stats.certificates} icon={Award} />
        <StatCard label="Progression moyenne" value={`${stats.avg_progress} %`} icon={TrendingUp} />
        <StatCard label="Taux de complétion" value={`${stats.completion_rate} %`} hint="Inscriptions terminées" icon={FileEdit} />
        <StatCard label="À accompagner" value={stats.attention} hint="Inactifs depuis 14 jours" icon={LifeBuoy} />
        {revenue && (
          <StatCard
            label="Revenus pédagogiques"
            value={fcfa(revenue.total)}
            hint={`${fcfa(revenue.month)} ce mois · ${revenue.count} paiement(s) vérifié(s)`}
            icon={TrendingUp}
            tone="gold"
          />
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Link
          to="/studio/formations/nouvelle"
          preload={false}
          className="inline-flex items-center gap-2 rounded-full bg-gold px-5 py-2.5 text-[12.5px] font-semibold text-forest-950 transition-transform hover:scale-[1.02]"
        >
          <PlusCircle className="h-4 w-4" /> Créer ma formation
        </Link>
        <Link
          to="/studio/transformation-ia"
          preload={false}
          className="inline-flex items-center gap-2 rounded-full border border-gold/45 bg-gold/[0.08] px-5 py-2.5 text-[12.5px] font-semibold text-gold transition-colors hover:bg-gold/15"
        >
          <Sparkles className="h-4 w-4" /> Créer une formation avec l'IA
        </Link>
        <Link
          to="/studio/formations"
          preload={false}
          className="rounded-full border border-white/15 px-4 py-2.5 text-[12px] text-ivory"
        >
          Gérer mes formations
        </Link>
      </div>

      {stats.courses_total === 0 ? (
        <div className="rounded-3xl border border-dashed border-white/15 p-12 text-center">
          <BookOpen className="mx-auto h-6 w-6 text-gold/60" />
          <p className="mt-4 font-display text-lg text-ivory">Votre première formation commence ici</p>
          <p className="mx-auto mt-2 max-w-md text-[12.5px] leading-relaxed text-mist/50">
            Créez votre formation, structurez vos modules et leçons, puis publiez-la dans le catalogue de votre académie.
          </p>
          <Link
            to="/studio/formations/nouvelle"
            preload={false}
            className="mt-5 inline-block rounded-full bg-gold px-5 py-2.5 text-[12.5px] font-semibold text-forest-950"
          >
            Créer ma formation
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
          <div className="rounded-2xl border border-white/10 bg-forest-900/50 p-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-mist/45">
              Évolution des inscriptions (8 mois)
            </p>
            <div className="mt-4 h-56">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={series} margin={{ top: 5, right: 10, left: -22, bottom: 0 }}>
                  <defs>
                    <linearGradient id="studioEnroll" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#F1C67F" stopOpacity={0.45} />
                      <stop offset="100%" stopColor="#F1C67F" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                  <XAxis dataKey="mois" tick={{ fill: "#CCD7D1", fontSize: 10, opacity: 0.6 }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fill: "#CCD7D1", fontSize: 10, opacity: 0.6 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{ background: "#0D1F1A", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12, fontSize: 12 }}
                    labelStyle={{ color: "#FAF6EB" }}
                  />
                  <Area type="monotone" dataKey="inscriptions" stroke="#F1C67F" strokeWidth={2} fill="url(#studioEnroll)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-forest-900/50 p-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-mist/45">
              Formations les plus suivies
            </p>
            {topCourses.length === 0 ? (
              <p className="mt-4 text-[12px] text-mist/40">Aucune formation pour l'instant.</p>
            ) : (
              <div className="mt-4 space-y-3">
                {topCourses.map((c) => (
                  <Link
                    key={c.id}
                    to="/studio/formations/$courseId"
                    params={{ courseId: c.id }}
                    preload={false}
                    className="block rounded-xl border border-white/[0.07] px-3 py-2.5 transition-colors hover:border-gold/30"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-[12.5px] text-ivory">{c.title}</p>
                      <span className="shrink-0 font-data text-[11px] text-gold">{c.students} inscrit(s)</span>
                    </div>
                    <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10">
                      <div className="h-full rounded-full bg-gold/70" style={{ width: `${c.avgProgress}%` }} />
                    </div>
                    <p className="mt-1 text-[10.5px] text-mist/40">Progression moyenne : {c.avgProgress} %</p>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {attention.length > 0 && (
        <div className="rounded-2xl border border-white/10 bg-forest-900/50 p-5">
          <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-mist/45">
            <AlertTriangle className="h-3.5 w-3.5 text-amber-300" /> Étudiants nécessitant un accompagnement
          </p>
          <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {attention.map((s) => (
              <Link
                key={s.id}
                to="/studio/suivi"
                preload={false}
                className="rounded-xl border border-white/[0.07] px-3 py-2.5 transition-colors hover:border-gold/30"
              >
                <p className="truncate text-[12.5px] text-ivory">{s.name}</p>
                <p className="truncate text-[11px] text-mist/45">{s.course}</p>
                <div className="mt-2 flex items-center justify-between text-[10.5px]">
                  <span className="font-data text-gold">{s.progress} %</span>
                  <span className={s.inactive ? "text-amber-300" : "text-mist/40"}>
                    {s.inactive ? "Inactif" : `Activité : ${shortDate(s.lastActivity)}`}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
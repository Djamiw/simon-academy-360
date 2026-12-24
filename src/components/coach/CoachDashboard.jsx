import { Link } from "@tanstack/react-router";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Users,
  UserPlus,
  Wallet,
  Clock3,
  Ticket,
  AlertTriangle,
  CalendarClock,
  TrendingUp,
} from "lucide-react";
import StatCard from "@/components/app/StatCard";
import CommandBar from "@/components/coach/CommandBar";
import { fcfa, shortDate } from "@/lib/format";

const PIE = ["#F1C67F", "#2F6656", "#8FB8A6", "#C79A4E", "#4B7A6A", "#E6D9B8"];

export default function CoachDashboard({ data, demo = false, onAsk, metrics }) {
  const { stats, revenueSeries, topCourses, domainSplit, needingHelp, appointments, nextEvent } = data;

  return (
    <div className="mx-auto max-w-[1180px] px-4 pt-8 sm:px-8 sm:pt-10">
      <div className="flex flex-col gap-2">
        <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-gold/70">Pilotage de l'académie</p>
        <h1 className="font-display text-[clamp(1.8rem,4vw,2.6rem)] leading-tight text-ivory">
          Bonjour Coach Simon,
        </h1>
        <p className="text-[14px] text-mist/60">Voici les informations importantes de votre journée.</p>
      </div>

      <div className="mt-7">
        <CommandBar demo={demo} onAsk={onAsk} metrics={metrics} usage={data.aiUsage?.direction} />
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Étudiants inscrits" value={stats.students_total.toLocaleString("fr-FR")} icon={Users} hint="Total académie" />
        <StatCard label="Étudiants actifs" value={stats.students_active.toLocaleString("fr-FR")} icon={TrendingUp} hint={`${Math.round((stats.students_active / Math.max(1, stats.students_total)) * 100)} % du total`} />
        <StatCard label="Nouvelles inscriptions" value={stats.new_signups} icon={UserPlus} hint="Ce mois-ci" />
        <StatCard label="Revenus du mois" value={fcfa(stats.revenue_month)} icon={Wallet} tone="gold" hint="Encaissé" />
        <StatCard label="Paiements en attente" value={fcfa(stats.pending_payments)} icon={Clock3} hint="À relancer" />
        <StatCard label="Participants conférence" value={stats.event_participants} icon={Ticket} hint={nextEvent ? shortDate(nextEvent.date) : "Aucun événement"} />
        <StatCard label="Étudiants à accompagner" value={stats.students_needing_help} icon={AlertTriangle} hint="Détectés par l'analyse pédagogique" />
        <StatCard label="Demandes de rendez-vous" value={stats.appointment_requests} icon={CalendarClock} hint="En attente de réponse" />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <div className="rounded-2xl border border-white/10 bg-forest-900/50 p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-[15px] text-ivory">Revenus & inscriptions</h2>
            <span className="text-[10.5px] uppercase tracking-[0.14em] text-mist/40">8 derniers mois</span>
          </div>
          <div className="mt-4 h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueSeries} margin={{ left: -18, right: 6, top: 6 }}>
                <defs>
                  <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#F1C67F" stopOpacity={0.45} />
                    <stop offset="100%" stopColor="#F1C67F" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="mois" tick={{ fill: "#8CA39B", fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "#8CA39B", fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v / 1000000}M`} />
                <Tooltip
                  contentStyle={{ background: "#0D1F1A", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 12, fontSize: 12 }}
                  labelStyle={{ color: "#FAF6EB" }}
                  formatter={(v) => fcfa(v)}
                />
                <Area type="monotone" dataKey="revenus" stroke="#F1C67F" strokeWidth={2} fill="url(#rev)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-forest-900/50 p-5">
          <h2 className="font-display text-[15px] text-ivory">Répartition par domaine</h2>
          <div className="mt-2 h-[190px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={domainSplit} dataKey="value" nameKey="name" innerRadius={44} outerRadius={68} paddingAngle={3} stroke="none">
                  {domainSplit.map((_, i) => (
                    <Cell key={i} fill={PIE[i % PIE.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ background: "#0D1F1A", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 12, fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-1 space-y-1.5">
            {domainSplit.slice(0, 4).map((d, i) => (
              <div key={d.name} className="flex items-center gap-2 text-[11.5px] text-mist/60">
                <span className="h-2 w-2 rounded-full" style={{ background: PIE[i % PIE.length] }} />
                <span className="flex-1 truncate">{d.name}</span>
                <span className="font-data text-mist/80">{d.value}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_1fr]">
        <div className="rounded-2xl border border-white/10 bg-forest-900/50 p-5">
          <h2 className="font-display text-[15px] text-ivory">Formations les plus suivies</h2>
          <div className="mt-4 h-[190px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topCourses} layout="vertical" margin={{ left: 4, right: 12 }}>
                <XAxis type="number" hide />
                <YAxis type="category" dataKey="title" width={118} tick={{ fill: "#8CA39B", fontSize: 9.5 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: "#0D1F1A", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 12, fontSize: 12 }} />
                <Bar dataKey="étudiants" fill="#2F6656" radius={[0, 6, 6, 0]} barSize={12} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-forest-900/50 p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-[15px] text-ivory">Étudiants à accompagner</h2>
            <span className="rounded-full bg-amber-400/10 px-2 py-0.5 text-[10px] font-semibold text-amber-300/80">
              {stats.students_needing_help}
            </span>
          </div>
          <div className="mt-3 space-y-2.5">
            {needingHelp.slice(0, 5).map((s) => (
              <div key={s.id} className="flex items-center gap-3 rounded-xl border border-white/5 bg-forest-950/40 px-3 py-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12.5px] font-medium text-ivory">{s.name}</p>
                  <p className="truncate text-[10.5px] text-mist/45">{s.course} · {s.city}</p>
                </div>
                <div className="w-16 shrink-0">
                  <div className="h-1 overflow-hidden rounded-full bg-white/10">
                    <div className="h-full rounded-full bg-gold/80" style={{ width: `${s.progress}%` }} />
                  </div>
                  <p className="mt-1 text-right font-data text-[10px] text-mist/50">{s.progress}%</p>
                </div>
              </div>
            ))}
          </div>
          <Link to={demo ? "/demo/coach" : "/agents"} className="mt-4 inline-block text-[11.5px] font-semibold text-gold">
            Confier un suivi à l'analyste pédagogique
          </Link>
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_1fr]">
        <div className="rounded-2xl border border-white/10 bg-forest-900/50 p-5">
          <h2 className="font-display text-[15px] text-ivory">Demandes de rendez-vous</h2>
          <div className="mt-3 space-y-2.5">
            {appointments.slice(0, 4).map((a) => (
              <div key={a.id} className="flex items-center justify-between gap-3 border-b border-white/5 pb-2.5 last:border-0">
                <div className="min-w-0">
                  <p className="truncate text-[12.5px] text-ivory">{a.requester_name}</p>
                  <p className="text-[10.5px] text-mist/45">
                    {a.type} · {shortDate(a.date)} · {a.time}
                  </p>
                </div>
                <span className="shrink-0 rounded-full border border-white/15 px-2 py-0.5 text-[10px] text-mist/60">
                  {a.status}
                </span>
              </div>
            ))}
          </div>
        </div>

        {nextEvent && (
          <div className="rounded-2xl border border-white/10 bg-forest-900/50 p-5">
            <p className="text-[10.5px] uppercase tracking-[0.18em] text-gold/70">Prochain événement</p>
            <h2 className="mt-2 font-display text-[16px] leading-snug text-ivory">{nextEvent.title}</h2>
            <p className="mt-1.5 text-[11.5px] text-mist/50">
              {shortDate(nextEvent.date)} · {nextEvent.location}
            </p>
            <div className="mt-4 flex items-center justify-between text-[11.5px] text-mist/60">
              <span>{nextEvent.seats_taken} / {nextEvent.capacity} places</span>
              <span className="font-data text-gold">
                {Math.round((nextEvent.seats_taken / Math.max(1, nextEvent.capacity)) * 100)} %
              </span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gold"
                style={{ width: `${Math.min(100, (nextEvent.seats_taken / Math.max(1, nextEvent.capacity)) * 100)}%` }}
              />
            </div>
            <Link
              to="/conferences/$eventId"
              params={{ eventId: nextEvent.id }}
              className="mt-4 inline-flex items-center gap-2 rounded-full border border-gold/40 px-4 py-2 text-[11.5px] font-semibold text-gold"
            >
              Gérer la billetterie
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
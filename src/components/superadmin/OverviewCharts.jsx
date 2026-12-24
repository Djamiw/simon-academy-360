import {
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";

const COLORS = ["#7C3AED", "#3B82F6", "#A78BFA", "#10B981", "#F59E0B", "#EF4444", "#60A5FA", "#34D399"];

const AXIS = { fontSize: 10.5, fill: "var(--sa-muted)" };
const tooltipStyle = {
  background: "var(--sa-surface)",
  border: "1px solid var(--sa-border-strong)",
  borderRadius: 12,
  fontSize: 12,
  color: "var(--sa-text)",
};

function ChartCard({ title, hint, children, className }) {
  return (
    <div className={`sa-card p-5 ${className ?? ""}`}>
      <div className="mb-3">
        <p className="text-[13px] font-semibold">{title}</p>
        {hint && <p className="text-[11px] text-[var(--sa-muted)]">{hint}</p>}
      </div>
      <div className="h-[220px] w-full">{children}</div>
    </div>
  );
}

export default function OverviewCharts({ metrics }) {
  const empty = !metrics;
  if (empty) return null;
  const hasRevenue = (metrics.revenueSeries ?? []).some((r) => r.abonnements > 0 || r.mise_en_service > 0);
  const hasAi = (metrics.aiPerAcademy ?? []).length > 0;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <ChartCard title="Évolution des revenus mensuels" hint="Abonnements récurrents et frais de mise en service (FCFA)">
        {hasRevenue ? (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={metrics.revenueSeries} margin={{ top: 4, right: 8, left: -14, bottom: 0 }}>
              <defs>
                <linearGradient id="saRev" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#7C3AED" stopOpacity={0.45} />
                  <stop offset="100%" stopColor="#7C3AED" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="var(--sa-border)" vertical={false} />
              <XAxis dataKey="mois" tick={AXIS} tickLine={false} axisLine={false} />
              <YAxis tick={AXIS} tickLine={false} axisLine={false} />
              <Tooltip contentStyle={tooltipStyle} />
              <Area type="monotone" dataKey="abonnements" name="Abonnements" stroke="#7C3AED" strokeWidth={2} fill="url(#saRev)" />
              <Area type="monotone" dataKey="mise_en_service" name="Mise en service" stroke="#3B82F6" strokeWidth={1.5} fill="transparent" />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <EmptyChart text="Aucun revenu d'abonnement enregistré pour le moment." />
        )}
      </ChartCard>

      <ChartCard title="Croissance du nombre d'académies" hint="Académies créées, cumul sur 12 mois">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={metrics.academiesGrowth} margin={{ top: 4, right: 8, left: -22, bottom: 0 }}>
            <CartesianGrid stroke="var(--sa-border)" vertical={false} />
            <XAxis dataKey="mois" tick={AXIS} tickLine={false} axisLine={false} />
            <YAxis tick={AXIS} tickLine={false} axisLine={false} allowDecimals={false} />
            <Tooltip contentStyle={tooltipStyle} />
            <Line type="monotone" dataKey="academies" name="Académies" stroke="#A78BFA" strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="Évolution du nombre d'étudiants" hint="Profils étudiants, cumul sur 12 mois">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={metrics.studentsGrowth} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
            <CartesianGrid stroke="var(--sa-border)" vertical={false} />
            <XAxis dataKey="mois" tick={AXIS} tickLine={false} axisLine={false} />
            <YAxis tick={AXIS} tickLine={false} axisLine={false} allowDecimals={false} />
            <Tooltip contentStyle={tooltipStyle} />
            <Line type="monotone" dataKey="etudiants" name="Étudiants" stroke="#3B82F6" strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="Répartition par abonnement" hint="Académies par formule">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={metrics.planSplit} dataKey="value" nameKey="name" innerRadius={52} outerRadius={82} paddingAngle={3} stroke="none">
              {metrics.planSplit.map((entry, i) => (
                <Cell key={entry.name} fill={COLORS[i % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip contentStyle={tooltipStyle} />
          </PieChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="Répartition géographique" hint="Académies par pays">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={metrics.geoSplit} margin={{ top: 4, right: 8, left: -22, bottom: 0 }}>
            <CartesianGrid stroke="var(--sa-border)" vertical={false} />
            <XAxis dataKey="name" tick={AXIS} tickLine={false} axisLine={false} />
            <YAxis tick={AXIS} tickLine={false} axisLine={false} allowDecimals={false} />
            <Tooltip contentStyle={tooltipStyle} />
            <Bar dataKey="value" name="Académies" fill="#10B981" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="Consommation IA par académie" hint="Requêtes réussies sur la période">
        {hasAi ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={metrics.aiPerAcademy} layout="vertical" margin={{ top: 4, right: 12, left: 10, bottom: 0 }}>
              <CartesianGrid stroke="var(--sa-border)" horizontal={false} />
              <XAxis type="number" tick={AXIS} tickLine={false} axisLine={false} allowDecimals={false} />
              <YAxis type="category" dataKey="name" tick={AXIS} tickLine={false} axisLine={false} width={120} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="requetes" name="Requêtes IA" fill="#A78BFA" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <EmptyChart text="Aucune consommation IA enregistrée sur la période." />
        )}
      </ChartCard>

      <ChartCard title="Évolution des dépenses techniques" hint="Dépenses renseignées par mois (FCFA)">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={metrics.expenseSeries} margin={{ top: 4, right: 8, left: -12, bottom: 0 }}>
            <CartesianGrid stroke="var(--sa-border)" vertical={false} />
            <XAxis dataKey="mois" tick={AXIS} tickLine={false} axisLine={false} />
            <YAxis tick={AXIS} tickLine={false} axisLine={false} />
            <Tooltip contentStyle={tooltipStyle} />
            <Bar dataKey="depenses" name="Dépenses" fill="#F59E0B" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="Taux de résiliation" hint="Abonnements archivés / abonnements enregistrés">
        {metrics.churnRate === null || metrics.churnRate === undefined ? (
          <EmptyChart text="Données insuffisantes pour calculer un taux de résiliation fiable." />
        ) : (
          <div className="flex h-full flex-col items-center justify-center">
            <p className="font-data text-[44px] font-semibold leading-none text-[var(--sa-warn)]">{metrics.churnRate} %</p>
            <p className="mt-2 text-[11.5px] text-[var(--sa-muted)]">Taux estimé sur les abonnements enregistrés</p>
          </div>
        )}
      </ChartCard>
    </div>
  );
}

function EmptyChart({ text }) {
  return (
    <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-[var(--sa-border)] px-4 text-center text-[11.5px] text-[var(--sa-muted)]">
      {text}
    </div>
  );
}
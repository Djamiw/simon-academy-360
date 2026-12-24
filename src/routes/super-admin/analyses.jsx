import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Building2, Users, GraduationCap, TrendingUp, Cpu, AlertTriangle } from "lucide-react";
import KpiCard from "@/components/superadmin/KpiCard";
import RangeFilter from "@/components/superadmin/RangeFilter";
import OverviewCharts from "@/components/superadmin/OverviewCharts";
import { SaCard, SaSectionTitle, SaSwitch } from "@/components/superadmin/SaCard";
import { getAnalyticsAdmin } from "@/lib/superAdminOps";
import { buildDemoMetrics } from "@/lib/platformDemoData";
import { rangeFor } from "@/lib/saRange";
import { fcfa } from "@/lib/format";

export const Route = createFileRoute("/super-admin/analyses")({
  loader: async () => getAnalyticsAdmin({ data: { range: rangeFor("12m") } }),
  head: () => ({ meta: [{ title: "Analyses et statistiques — MentorIA" }] }),
  component: AnalyticsPage,
});

function AnalyticsPage() {
  const initial = Route.useLoaderData();
  const fetchAnalytics = useServerFn(getAnalyticsAdmin);
  const [data, setData] = useState(initial);
  const [range, setRange] = useState("12m");
  const [custom, setCustom] = useState({ from: "", to: "" });
  const [loading, setLoading] = useState(false);
  const [demo, setDemo] = useState(false);

  const refresh = async (nextRange = range, nextCustom = custom) => {
    setLoading(true);
    try {
      setData(await fetchAnalytics({ data: { range: rangeFor(nextRange, nextCustom) } }));
    } finally {
      setLoading(false);
    }
  };
  const changeRange = (next) => {
    setRange(next);
    if (next === "custom" && (!custom.from || !custom.to)) return;
    refresh(next);
  };

  const metrics = demo ? buildDemoMetrics() : data;
  const c = metrics.counts;
  const f = metrics.finance;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-[24px] font-semibold tracking-tight">Analyses et statistiques</h1>
        <p className="mt-1 text-[13px] text-[var(--sa-muted)]">
          Indicateurs calculés à partir des données réelles de la plateforme. Le mode démonstration utilise des données
          fictives et n'affecte aucune statistique.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className={demo ? "pointer-events-none opacity-40" : ""}>
          <RangeFilter value={range} onChange={changeRange} custom={custom} onCustomChange={setCustom} />
        </div>
        <label className="flex items-center gap-2 text-[12px] text-[var(--sa-muted)]">
          Mode démonstration
          <SaSwitch checked={demo} onChange={setDemo} />
        </label>
      </div>
      {loading && <p className="text-[12px] text-[var(--sa-muted)]">Actualisation…</p>}
      {demo && (
        <div className="rounded-xl border border-[#F59E0B]/30 bg-[#F59E0B]/10 px-4 py-2.5 text-[12px] text-[#FBBF24]">
          Données de démonstration fictives — les statistiques réelles ne sont pas modifiées.
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <KpiCard icon={Building2} label="Académies" value={c.academies_total} hint={`${c.active} actives · ${c.trial} en essai`} />
        <KpiCard icon={Users} label="Étudiants" value={c.students_total} hint={`${c.new_students} nouveaux sur la période`} tone="blue" />
        <KpiCard icon={GraduationCap} label="Formations" value={c.courses_total} hint={`${c.coaches} coachs / responsables`} />
        <KpiCard icon={TrendingUp} label="MRR" value={fcfa(f.mrr)} hint={`ARR ${fcfa(f.arr)}`} tone="success" />
        <KpiCard icon={Cpu} label="Consommation IA" value={`${c.ai_percent ?? "—"} %`} hint={`${c.ai_requests} requêtes / ${c.ai_quota} de quota`} />
        <KpiCard icon={AlertTriangle} label="Échéances (30 j)" value={metrics.expiring.length} hint={`Impayés : ${f.unpaid_count}`} tone={metrics.expiring.length ? "warn" : "default"} />
      </div>

      <SaCard>
        <SaSectionTitle
          title="Graphiques de pilotage"
          subtitle={demo ? "Données fictives de démonstration" : "Calculés à partir des données réelles"}
        />
        <OverviewCharts metrics={metrics} />
      </SaCard>

      <SaCard>
        <SaSectionTitle title="Taux de résiliation" subtitle="Affiché uniquement lorsque les données sont suffisantes" />
        <p className="font-data text-[26px] font-semibold">
          {metrics.churnRate !== null && metrics.churnRate !== undefined ? `${metrics.churnRate} %` : "Non disponible"}
        </p>
        <p className="mt-1 text-[12px] text-[var(--sa-muted)]">
          {metrics.churnRate !== null && metrics.churnRate !== undefined
            ? "Part des abonnements archivés parmi les abonnements engagés."
            : "Il faut au moins trois abonnements engagés et une résiliation enregistrée pour calculer ce taux."}
        </p>
      </SaCard>
    </div>
  );
}
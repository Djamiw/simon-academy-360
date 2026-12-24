import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  Building2,
  CheckCircle2,
  Clock,
  Ban,
  Users,
  GraduationCap,
  BookOpen,
  TrendingUp,
  Wallet,
  Calendar,
  AlertTriangle,
  Cpu,
  Receipt,
  CircleDollarSign,
  PlusCircle,
  Sparkles,
  ShieldCheck,
} from "lucide-react";
import KpiCard from "@/components/superadmin/KpiCard";
import RangeFilter from "@/components/superadmin/RangeFilter";
import OverviewCharts from "@/components/superadmin/OverviewCharts";
import { SaCard, SaSectionTitle, SaSwitch } from "@/components/superadmin/SaCard";
import { claimPlatformOwnership, getOverview } from "@/lib/superAdmin";
import { rangeFor } from "@/lib/saRange";
import { buildDemoMetrics } from "@/lib/platformDemoData";
import { fcfa, shortDate } from "@/lib/format";

export const Route = createFileRoute("/super-admin/")({
  loader: async () => {
    const overview = await getOverview({ data: { range: rangeFor("12m") } });
    return { overview };
  },
  head: () => ({ meta: [{ title: "Vue d'ensemble — MentorIA" }] }),
  component: OverviewPage,
});

function OverviewPage() {
  const { overview } = Route.useLoaderData();
  const { sa } = Route.useRouteContext();
  const fetchOverview = useServerFn(getOverview);
  const claim = useServerFn(claimPlatformOwnership);

  const [range, setRange] = useState("12m");
  const [custom, setCustom] = useState({ from: "", to: "" });
  const [real, setReal] = useState(overview);
  const [loading, setLoading] = useState(false);
  const [demo, setDemo] = useState(false);
  const [today, setToday] = useState("");
  const [claiming, setClaiming] = useState(false);
  const [claimError, setClaimError] = useState("");

  useEffect(() => {
    setToday(
      new Date().toLocaleDateString("fr-FR", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "Africa/Ouagadougou",
      })
    );
  }, []);

  if (sa.needsClaim) {
    return (
      <SaCard className="mx-auto mt-10 max-w-lg text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--sa-primary)]/15 text-[var(--sa-primary-soft)]">
          <ShieldCheck className="h-6 w-6" />
        </span>
        <h1 className="mt-4 font-heading text-[21px] font-semibold">Initialiser le compte propriétaire</h1>
        <p className="mt-2 text-[12.5px] leading-relaxed text-[var(--sa-muted)]">
          Aucun propriétaire n'est encore enregistré pour la plateforme. En tant qu'administrateur
          plateforme, vous pouvez enregistrer définitivement votre adresse ({sa.user.email}) comme
          propriétaire autorisé de MentorIA. Cette opération est unique et journalisée.
        </p>
        {claimError && <p className="mt-3 text-[12px] text-[#F87171]">{claimError}</p>}
        <button
          disabled={claiming}
          onClick={async () => {
            setClaiming(true);
            setClaimError("");
            try {
              await claim();
              window.location.reload();
            } catch (e) {
              setClaimError(e?.message ?? "Opération impossible");
              setClaiming(false);
            }
          }}
          className="sa-btn sa-btn-primary mt-5 w-full"
        >
          {claiming ? "Enregistrement…" : "Enregistrer mon accès propriétaire"}
        </button>
      </SaCard>
    );
  }

  const metrics = demo ? buildDemoMetrics() : real;
  const c = metrics.counts;
  const f = metrics.finance;
  const firstName = sa.user.first_name || "";

  const changeRange = async (next) => {
    setRange(next);
    if (next === "custom" && (!custom.from || !custom.to)) return;
    setLoading(true);
    try {
      const res = await fetchOverview({ data: { range: rangeFor(next, custom) } });
      setReal(res);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-heading text-[26px] font-semibold leading-tight tracking-tight">
            Bonjour{firstName ? ` ${firstName}` : ""},
          </h1>
          <p className="mt-1 text-[13.5px] text-[var(--sa-muted)]">
            Voici la situation de votre entreprise aujourd'hui.
          </p>
          <p className="mt-2 text-[11.5px] capitalize text-[var(--sa-muted)]">{today}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link to="/super-admin/creer-academie" preload={false} className="sa-btn sa-btn-primary">
            <PlusCircle className="h-4 w-4" /> Créer une académie
          </Link>
          <Link to="/super-admin/assistant" preload={false} className="sa-btn sa-btn-ghost">
            <Sparkles className="h-4 w-4" /> Consulter mon assistant IA
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <RangeFilter value={range} onChange={changeRange} custom={custom} onCustomChange={setCustom} />
        <div className="flex items-center gap-2.5 rounded-xl border border-[var(--sa-border)] bg-[var(--sa-surface)] px-3 py-2">
          <SaSwitch checked={demo} onChange={setDemo} />
          <div className="leading-tight">
            <p className="text-[11.5px] font-semibold">Mode démonstration</p>
            <p className="text-[10px] text-[var(--sa-muted)]">Données fictives, jamais enregistrées</p>
          </div>
        </div>
      </div>

      {demo && (
        <div className="rounded-xl border border-[var(--sa-primary)]/35 bg-[var(--sa-primary)]/10 px-4 py-3 text-[12px]">
          <strong>Mode démonstration actif.</strong> Les chiffres et graphiques affichés sont
          entièrement fictifs et n'affectent aucune statistique réelle de MentorIA.
        </div>
      )}

      {loading && <p className="text-[12px] text-[var(--sa-muted)]">Actualisation des indicateurs…</p>}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard icon={Building2} label="Académies" value={c.academies_total} hint={`${c.draft} en brouillon / configuration`} />
        <KpiCard icon={CheckCircle2} label="Académies actives" value={c.active} tone="success" />
        <KpiCard icon={Clock} label="En période d'essai" value={c.trial} tone="warn" />
        <KpiCard icon={Ban} label="Suspendues" value={c.suspended} tone="danger" />
        <KpiCard icon={Users} label="Étudiants" value={c.students_total} tone="blue" hint={`+${c.new_students} sur la période`} />
        <KpiCard icon={GraduationCap} label="Coachs / responsables" value={c.coaches} />
        <KpiCard icon={BookOpen} label="Formations" value={c.courses_total} />
        <KpiCard icon={TrendingUp} label="Revenus mensuels récurrents" value={fcfa(f.mrr)} tone="success" hint="Abonnements actifs, annuel normalisé /12" />
        <KpiCard icon={Wallet} label="Revenus annuels récurrents" value={fcfa(f.arr)} hint="MRR × 12" />
        <KpiCard icon={Calendar} label="Abonnements à échéance" value={metrics.expiring.length} tone="warn" hint="Sous 30 jours" />
        <KpiCard icon={AlertTriangle} label="Factures impayées" value={f.unpaid_count} tone="danger" hint={fcfa(f.unpaid_amount)} />
        <KpiCard
          icon={Cpu}
          label="Consommation IA"
          value={c.ai_requests}
          hint={c.ai_quota ? `${c.ai_percent} % du quota (${c.ai_quota})` : "Quota non renseigné"}
        />
        <KpiCard
          icon={Receipt}
          label="Coûts opérationnels"
          value={f.has_costs ? fcfa(f.costs_range) : "Non renseigné"}
          hint="Dépenses saisies sur la période"
        />
        <KpiCard
          icon={CircleDollarSign}
          label="Marge estimée"
          value={f.margin_month !== null ? fcfa(f.margin_month) : "Non disponible"}
          tone="success"
          hint={f.margin_rate !== null ? `${f.margin_rate} % du MRR` : "Renseignez les coûts pour l'estimer"}
        />
      </div>

      <div>
        <SaSectionTitle title="Graphiques de pilotage" subtitle={demo ? "Données de démonstration fictives" : "Calculés à partir des données réelles de la plateforme"} />
        <OverviewCharts metrics={metrics} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <SaCard>
          <SaSectionTitle title="Échéances à venir" subtitle="Abonnements et essais arrivant à échéance sous 30 jours" />
          {metrics.expiring.length === 0 ? (
            <p className="text-[12.5px] text-[var(--sa-muted)]">Aucune échéance dans les 30 prochains jours.</p>
          ) : (
            <ul className="divide-y divide-[var(--sa-border)]">
              {metrics.expiring.map((e) => (
                <li key={e.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-[12.5px] font-medium">{e.academy_name}</p>
                    <p className="text-[11px] text-[var(--sa-muted)]">{e.plan_name} · {e.status === "essai" ? "Fin d'essai" : "Renouvellement"}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-[12px] font-semibold">{shortDate(e.date)}</p>
                    <p className="text-[11px] text-[var(--sa-muted)]">{fcfa(e.amount_fcfa)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </SaCard>

        <SaCard>
          <SaSectionTitle title="Revenus par académie" subtitle="Abonnements facturés par MentorIA (hors revenus propres des académies)" />
          {metrics.revenuePerAcademy.length === 0 ? (
            <p className="text-[12.5px] text-[var(--sa-muted)]">Aucune académie enregistrée.</p>
          ) : (
            <ul className="divide-y divide-[var(--sa-border)]">
              {metrics.revenuePerAcademy.slice(0, 6).map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-[12.5px] font-medium">{r.name}</p>
                    <p className="text-[11px] text-[var(--sa-muted)]">{r.plan_name} · {r.students} étudiant(s)</p>
                  </div>
                  <p className="shrink-0 font-data text-[12.5px] font-semibold">{fcfa(r.mrr)}<span className="text-[10.5px] font-normal text-[var(--sa-muted)]">/mois</span></p>
                </li>
              ))}
            </ul>
          )}
        </SaCard>
      </div>
    </div>
  );
}
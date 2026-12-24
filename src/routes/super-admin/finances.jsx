import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ResponsiveContainer, AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";
import { Download, Printer, Plus, Trash2, TrendingUp, Wallet, Receipt, CircleDollarSign, AlertTriangle } from "lucide-react";
import KpiCard from "@/components/superadmin/KpiCard";
import RangeFilter from "@/components/superadmin/RangeFilter";
import { SaCard, SaSectionTitle } from "@/components/superadmin/SaCard";
import { TInput, TSelect } from "@/components/superadmin/fields";
import { addPlatformExpense, deletePlatformExpense, getFinancesAdmin } from "@/lib/superAdmin";
import { rangeFor } from "@/lib/saRange";
import { fcfa, shortDate } from "@/lib/format";

export const Route = createFileRoute("/super-admin/finances")({
  loader: async () => getFinancesAdmin({ data: { range: rangeFor("12m") } }),
  head: () => ({ meta: [{ title: "Revenus et rentabilité — MentorIA" }] }),
  component: FinancesPage,
});

const CATEGORIES = [
  { value: "ia", label: "Coûts IA" },
  { value: "stockage", label: "Stockage" },
  { value: "video", label: "Vidéo" },
  { value: "infrastructure", label: "Infrastructure" },
  { value: "marketing", label: "Marketing" },
  { value: "autre", label: "Autre" },
];
const AXIS = { fontSize: 10.5, fill: "var(--sa-muted)" };
const tooltipStyle = { background: "var(--sa-surface)", border: "1px solid var(--sa-border-strong)", borderRadius: 12, fontSize: 12 };

function downloadCsv(filename, rows) {
  const csv = rows
    .map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(";"))
    .join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function FinancesPage() {
  const initial = Route.useLoaderData();
  const fetchFinances = useServerFn(getFinancesAdmin);
  const addExpense = useServerFn(addPlatformExpense);
  const removeExpense = useServerFn(deletePlatformExpense);

  const [data, setData] = useState(initial);
  const [range, setRange] = useState("12m");
  const [custom, setCustom] = useState({ from: "", to: "" });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [exp, setExp] = useState({
    label: "",
    category: "ia",
    amount_fcfa: "",
    date: new Date().toISOString().slice(0, 10),
    note: "",
  });

  const refresh = async (nextRange = range, nextCustom = custom) => {
    setLoading(true);
    try {
      setData(await fetchFinances({ data: { range: rangeFor(nextRange, nextCustom) } }));
    } finally {
      setLoading(false);
    }
  };

  const changeRange = (next) => {
    setRange(next);
    if (next === "custom" && (!custom.from || !custom.to)) return;
    refresh(next);
  };

  const submitExpense = async () => {
    if (!exp.label || !Number(exp.amount_fcfa)) {
      toast.error("Libellé et montant obligatoires");
      return;
    }
    setSaving(true);
    try {
      await addExpense({
        data: { ...exp, amount_fcfa: Number(exp.amount_fcfa), date: new Date(exp.date).toISOString() },
      });
      setExp({ label: "", category: "ia", amount_fcfa: "", date: new Date().toISOString().slice(0, 10), note: "" });
      await refresh();
      toast.success("Dépense enregistrée");
    } catch (e) {
      toast.error(e?.message ?? "Enregistrement impossible");
    } finally {
      setSaving(false);
    }
  };

  const removeExp = async (id) => {
    await removeExpense({ data: { id } });
    await refresh();
    toast.success("Dépense supprimée");
  };

  const f = data.finance;

  const exportCsv = () =>
    downloadCsv("mentoria-revenus-par-academie.csv", [
      ["Académie", "Formule", "Statut", "Étudiants", "Requêtes IA", "MRR (FCFA)", "Coût estimé (FCFA)", "Marge (FCFA)"],
      ...data.revenuePerAcademy.map((r) => [
        r.name,
        r.plan_name,
        r.status,
        r.students,
        r.ai_used,
        r.mrr,
        r.estimated_cost ?? "Non renseigné",
        r.estimated_cost !== null ? r.mrr - r.estimated_cost : "Non renseigné",
      ]),
      [],
      ["MRR", f.mrr],
      ["ARR", f.arr],
      ["Mise en service", f.setup_revenue],
      ["Impayés", f.unpaid_amount],
      ["Coûts opérationnels (période)", f.costs_range],
      ["Marge estimée", f.margin_month ?? "Non disponible"],
    ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-heading text-[24px] font-semibold tracking-tight">Revenus et rentabilité</h1>
          <p className="mt-1 text-[13px] text-[var(--sa-muted)]">
            Uniquement les revenus de MentorIA (abonnements et prestations facturés aux académies). Les revenus propres des
            académies ne sont jamais additionnés.
          </p>
        </div>
        <div className="flex items-center gap-2 print:hidden">
          <button onClick={exportCsv} className="sa-btn sa-btn-ghost"><Download className="h-4 w-4" /> Export CSV</button>
          <button onClick={() => window.print()} className="sa-btn sa-btn-ghost"><Printer className="h-4 w-4" /> Rapport imprimable</button>
        </div>
      </div>

      <div className="print:hidden">
        <RangeFilter value={range} onChange={changeRange} custom={custom} onCustomChange={setCustom} />
      </div>
      {loading && <p className="text-[12px] text-[var(--sa-muted)]">Actualisation…</p>}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard icon={TrendingUp} label="MRR" value={fcfa(f.mrr)} hint="Abonnements actifs, annuel normalisé /12" tone="success" />
        <KpiCard icon={Wallet} label="ARR" value={fcfa(f.arr)} hint="MRR × 12" />
        <KpiCard icon={Receipt} label="Mise en service" value={fcfa(f.setup_revenue)} hint="Frais ponctuels sur la période" />
        <KpiCard icon={AlertTriangle} label="Impayés" value={fcfa(f.unpaid_amount)} tone="danger" hint={`${f.unpaid_count} abonnement(s) en retard`} />
        <KpiCard icon={CircleDollarSign} label="Coûts opérationnels" value={f.has_costs ? fcfa(f.costs_range) : "Non renseigné"} hint={`Dont IA : ${fcfa(f.ai_costs)}`} />
        <KpiCard icon={CircleDollarSign} label="Marge mensuelle estimée" value={f.margin_month !== null ? fcfa(f.margin_month) : "Non disponible"} tone="success" hint={f.margin_rate !== null ? `${f.margin_rate} % du MRR` : "Coûts non renseignés"} />
        <KpiCard icon={Wallet} label="Montants facturés" value={fcfa(f.billed)} hint="Abonnements actifs" />
        <KpiCard icon={Wallet} label="Montants encaissés" value={fcfa(f.collected)} hint="Hors impayés" tone="blue" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <SaCard>
          <SaSectionTitle title="Revenus mensuels" subtitle="Abonnements récurrents et mise en service (FCFA)" />
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.revenueSeries} margin={{ top: 4, right: 8, left: -14, bottom: 0 }}>
                <defs>
                  <linearGradient id="finRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#7C3AED" stopOpacity={0.45} />
                    <stop offset="100%" stopColor="#7C3AED" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="var(--sa-border)" vertical={false} />
                <XAxis dataKey="mois" tick={AXIS} tickLine={false} axisLine={false} />
                <YAxis tick={AXIS} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Area type="monotone" dataKey="abonnements" name="Abonnements" stroke="#7C3AED" strokeWidth={2} fill="url(#finRev)" />
                <Area type="monotone" dataKey="mise_en_service" name="Mise en service" stroke="#3B82F6" strokeWidth={1.5} fill="transparent" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </SaCard>
        <SaCard>
          <SaSectionTitle title="Dépenses par mois" subtitle="Dépenses saisies pour la plateforme (FCFA)" />
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.expenseSeries} margin={{ top: 4, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid stroke="var(--sa-border)" vertical={false} />
                <XAxis dataKey="mois" tick={AXIS} tickLine={false} axisLine={false} />
                <YAxis tick={AXIS} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="depenses" name="Dépenses" fill="#F59E0B" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SaCard>
      </div>

      <SaCard className="!p-0">
        <div className="p-4">
          <p className="text-[13px] font-semibold">Marge estimée par académie</p>
          <p className="text-[11px] text-[var(--sa-muted)]">Le coût réel par client n'étant pas accessible, la marge reste « Non renseigné » tant qu'aucun coût n'est saisi.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-[12px]">
            <thead className="border-y border-[var(--sa-border)] text-[10.5px] uppercase tracking-wider text-[var(--sa-muted)]">
              <tr>
                <th className="px-4 py-2.5">Académie</th>
                <th className="px-4 py-2.5">Formule</th>
                <th className="px-4 py-2.5">Étudiants</th>
                <th className="px-4 py-2.5">Requêtes IA</th>
                <th className="px-4 py-2.5">MRR</th>
                <th className="px-4 py-2.5">Coût estimé</th>
                <th className="px-4 py-2.5">Marge</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--sa-border)]">
              {data.revenuePerAcademy.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-2.5 font-medium">{r.name}</td>
                  <td className="px-4 py-2.5">{r.plan_name}</td>
                  <td className="px-4 py-2.5 font-data">{r.students}</td>
                  <td className="px-4 py-2.5 font-data">{r.ai_used}</td>
                  <td className="px-4 py-2.5 font-data">{fcfa(r.mrr)}</td>
                  <td className="px-4 py-2.5 font-data text-[var(--sa-muted)]">{r.estimated_cost !== null ? fcfa(r.estimated_cost) : "Non renseigné"}</td>
                  <td className="px-4 py-2.5 font-data">{r.estimated_cost !== null ? fcfa(r.mrr - r.estimated_cost) : "Non renseigné"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SaCard>

      <SaCard className="print:hidden">
        <SaSectionTitle title="Dépenses de la plateforme" subtitle="Saisie manuelle des coûts opérationnels (IA, stockage, vidéo, etc.)" />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <TInput label="Libellé" value={exp.label} onChange={(v) => setExp((e) => ({ ...e, label: v }))} />
          <TSelect label="Catégorie" value={exp.category} onChange={(v) => setExp((e) => ({ ...e, category: v }))} options={CATEGORIES} />
          <TInput label="Montant (FCFA)" type="number" value={exp.amount_fcfa} onChange={(v) => setExp((e) => ({ ...e, amount_fcfa: v }))} />
          <TInput label="Date" type="date" value={exp.date} onChange={(v) => setExp((e) => ({ ...e, date: v }))} />
          <div className="flex items-end">
            <button onClick={submitExpense} disabled={saving} className="sa-btn sa-btn-primary w-full">
              <Plus className="h-4 w-4" /> {saving ? "Ajout…" : "Ajouter"}
            </button>
          </div>
        </div>
        {data.expenses.length > 0 && (
          <ul className="mt-4 divide-y divide-[var(--sa-border)]">
            {data.expenses.map((e) => (
              <li key={e.id} className="flex items-center justify-between gap-3 py-2.5 text-[12px]">
                <div className="min-w-0">
                  <p className="font-medium">{e.label}</p>
                  <p className="text-[11px] text-[var(--sa-muted)]">{e.category} · {shortDate(e.date)}{e.note ? ` · ${e.note}` : ""}</p>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <span className="font-data font-semibold">{fcfa(e.amount_fcfa)}</span>
                  <button onClick={() => removeExp(e.id)} className="rounded-lg p-1.5 text-[var(--sa-muted)] hover:text-[#F87171]" title="Supprimer">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </SaCard>
    </div>
  );
}
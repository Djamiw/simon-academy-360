import { useState } from "react";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";
import { Plus, Trash2, Receipt } from "lucide-react";
import KpiCard from "@/components/superadmin/KpiCard";
import { SaCard, SaEmpty, SaSectionTitle } from "@/components/superadmin/SaCard";
import { TInput, TSelect } from "@/components/superadmin/fields";
import { addPlatformExpense, deletePlatformExpense } from "@/lib/superAdmin";
import { getExpensesAdmin } from "@/lib/superAdminOps";
import { fcfa, shortDate } from "@/lib/format";

export const Route = createFileRoute("/super-admin/depenses")({
  loader: async () => getExpensesAdmin(),
  head: () => ({ meta: [{ title: "Dépenses — MentorIA" }] }),
  component: ExpensesPage,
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

function ExpensesPage() {
  const { expenses, series, byCategory, total } = Route.useLoaderData();
  const router = useRouter();
  const addExpense = useServerFn(addPlatformExpense);
  const removeExpense = useServerFn(deletePlatformExpense);
  const [saving, setSaving] = useState(false);
  const [exp, setExp] = useState({
    label: "",
    category: "ia",
    amount_fcfa: "",
    date: new Date().toISOString().slice(0, 10),
    note: "",
  });

  const submit = async () => {
    if (!exp.label || !Number(exp.amount_fcfa)) {
      toast.error("Libellé et montant obligatoires");
      return;
    }
    setSaving(true);
    try {
      await addExpense({ data: { ...exp, amount_fcfa: Number(exp.amount_fcfa), date: new Date(exp.date).toISOString() } });
      setExp({ label: "", category: "ia", amount_fcfa: "", date: new Date().toISOString().slice(0, 10), note: "" });
      await router.invalidate();
      toast.success("Dépense enregistrée");
    } catch (e) {
      toast.error(e?.message ?? "Enregistrement impossible");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id) => {
    await removeExpense({ data: { id } });
    await router.invalidate();
    toast.success("Dépense supprimée");
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-[24px] font-semibold tracking-tight">Dépenses</h1>
        <p className="mt-1 text-[13px] text-[var(--sa-muted)]">
          Coûts opérationnels saisis manuellement pour la plateforme (IA, stockage, vidéo, infrastructure…). Aucune
          dépense n'est déduite automatiquement d'une facture ou d'un paiement.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard icon={Receipt} label="Total des dépenses saisies" value={fcfa(total)} hint={`${expenses.length} ligne(s)`} />
        {byCategory.slice(0, 3).map((c) => (
          <KpiCard key={c.name} icon={Receipt} label={`Catégorie : ${c.name}`} value={fcfa(c.value)} tone="warn" />
        ))}
      </div>

      <SaCard>
        <SaSectionTitle title="Dépenses par mois" subtitle="Montants saisis (FCFA)" />
        <div className="h-[220px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={series} margin={{ top: 4, right: 8, left: -12, bottom: 0 }}>
              <CartesianGrid stroke="var(--sa-border)" vertical={false} />
              <XAxis dataKey="mois" tick={AXIS} tickLine={false} axisLine={false} />
              <YAxis tick={AXIS} tickLine={false} axisLine={false} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="depenses" name="Dépenses" fill="#F59E0B" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </SaCard>

      <SaCard>
        <SaSectionTitle title="Ajouter une dépense" />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <TInput label="Libellé" value={exp.label} onChange={(v) => setExp((e) => ({ ...e, label: v }))} />
          <TSelect label="Catégorie" value={exp.category} onChange={(v) => setExp((e) => ({ ...e, category: v }))} options={CATEGORIES} />
          <TInput label="Montant (FCFA)" type="number" value={exp.amount_fcfa} onChange={(v) => setExp((e) => ({ ...e, amount_fcfa: v }))} />
          <TInput label="Date" type="date" value={exp.date} onChange={(v) => setExp((e) => ({ ...e, date: v }))} />
          <div className="flex items-end">
            <button onClick={submit} disabled={saving} className="sa-btn sa-btn-primary w-full">
              <Plus className="h-4 w-4" /> {saving ? "Ajout…" : "Ajouter"}
            </button>
          </div>
        </div>
      </SaCard>

      {expenses.length === 0 ? (
        <SaEmpty title="Aucune dépense saisie" hint="Les coûts opérationnels renseignés apparaîtront ici." />
      ) : (
        <SaCard className="!p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-[12px]">
              <thead className="border-b border-[var(--sa-border)] text-[10.5px] uppercase tracking-wider text-[var(--sa-muted)]">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Libellé</th>
                  <th className="px-4 py-3">Catégorie</th>
                  <th className="px-4 py-3">Montant</th>
                  <th className="px-4 py-3">Note</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--sa-border)]">
                {expenses.map((e) => (
                  <tr key={e.id}>
                    <td className="px-4 py-2.5 text-[var(--sa-muted)]">{shortDate(e.date)}</td>
                    <td className="px-4 py-2.5 font-medium">{e.label}</td>
                    <td className="px-4 py-2.5">{e.category}</td>
                    <td className="px-4 py-2.5 font-data">{fcfa(e.amount_fcfa)}</td>
                    <td className="px-4 py-2.5 text-[var(--sa-muted)]">{e.note || "—"}</td>
                    <td className="px-4 py-2.5 text-right">
                      <button onClick={() => remove(e.id)} className="rounded-lg p-1.5 text-[var(--sa-muted)] hover:text-[#F87171]" title="Supprimer">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SaCard>
      )}
    </div>
  );
}
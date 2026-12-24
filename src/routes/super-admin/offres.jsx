import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { PlusCircle, Pencil, Check } from "lucide-react";
import { SaCard, SaSectionTitle } from "@/components/superadmin/SaCard";
import PlanForm from "@/components/superadmin/PlanForm";
import { listPlansAdmin, savePlanAdmin } from "@/lib/superAdmin";
import { fcfa } from "@/lib/format";

export const Route = createFileRoute("/super-admin/offres")({
  loader: async () => listPlansAdmin(),
  head: () => ({ meta: [{ title: "Offres et tarifs — MentorIA" }] }),
  component: PlansPage,
});

function PlansPage() {
  const initial = Route.useLoaderData();
  const fetchPlans = useServerFn(listPlansAdmin);
  const saveFn = useServerFn(savePlanAdmin);

  const [data, setData] = useState(initial);
  const [editing, setEditing] = useState(null); // null | "new" | plan
  const [saving, setSaving] = useState(false);

  const refresh = async () => setData(await fetchPlans());

  const save = async (plan, done) => {
    setSaving(true);
    try {
      await saveFn({ data: { plan } });
      await refresh();
      done?.();
      setEditing(null);
      toast.success("Offre enregistrée");
    } catch (e) {
      toast.error(e?.message ?? "Enregistrement impossible");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-heading text-[24px] font-semibold tracking-tight">Offres et tarifs</h1>
          <p className="mt-1 text-[13px] text-[var(--sa-muted)]">
            Trois formules modifiables et des formules personnalisées. Les tarifs sont des hypothèses de démonstration :
            ils ne sont jamais appliqués automatiquement aux académies existantes.
          </p>
        </div>
        <button onClick={() => setEditing("new")} className="sa-btn sa-btn-primary">
          <PlusCircle className="h-4 w-4" /> Créer une formule personnalisée
        </button>
      </div>

      {editing && (
        <PlanForm
          key={editing === "new" ? "new" : editing.id}
          plan={editing === "new" ? null : editing}
          modules={data.modules}
          saving={saving}
          onSave={save}
          onCancel={() => setEditing(null)}
        />
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        {data.plans.map((p) => (
          <SaCard key={p.id} className="flex flex-col">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[14px] font-semibold">{p.name}</p>
                <p className="text-[11px] text-[var(--sa-muted)]">{p.description || "—"}</p>
              </div>
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${p.is_active ? "bg-[var(--sa-success)]/15 text-[var(--sa-success)]" : "bg-[var(--sa-surface-2)] text-[var(--sa-muted)]"}`}>
                {p.is_active ? "Active" : "Masquée"}
              </span>
            </div>
            <p className="mt-3 font-data text-[24px] font-semibold">{fcfa(p.monthly_price_fcfa)}<span className="text-[11px] font-normal text-[var(--sa-muted)]">/mois</span></p>
            <p className="text-[11px] text-[var(--sa-muted)]">{fcfa(p.yearly_price_fcfa)}/an · essai {p.trial_days} j</p>
            <ul className="mt-3 space-y-1 text-[11.5px] text-[var(--sa-muted)]">
              <li>{p.max_students} étudiants actifs</li>
              <li>{p.max_collaborators} collaborateurs</li>
              <li>{p.ai_quota} requêtes IA / mois</li>
              <li>{p.storage_quota} Go de stockage</li>
              <li>{p.modules?.length ?? 0} modules inclus</li>
            </ul>
            {p.highlights?.length > 0 && (
              <ul className="mt-3 space-y-1 text-[11.5px]">
                {p.highlights.map((h) => (
                  <li key={h} className="flex items-start gap-1.5">
                    <Check className="mt-0.5 h-3 w-3 shrink-0 text-[var(--sa-success)]" /> {h}
                  </li>
                ))}
              </ul>
            )}
            <button onClick={() => setEditing(p)} className="sa-btn sa-btn-ghost mt-4 w-full">
              <Pencil className="h-3.5 w-3.5" /> Modifier cette offre
            </button>
          </SaCard>
        ))}
      </div>
    </div>
  );
}
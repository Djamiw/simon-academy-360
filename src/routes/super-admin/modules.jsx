import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Boxes } from "lucide-react";
import { SaCard, SaEmpty, SaSectionTitle, SaSwitch } from "@/components/superadmin/SaCard";
import { getModulesAdmin, setAcademyModule } from "@/lib/superAdminOps";

export const Route = createFileRoute("/super-admin/modules")({
  loader: async () => getModulesAdmin(),
  head: () => ({ meta: [{ title: "Modules et fonctionnalités — MentorIA" }] }),
  component: ModulesPage,
});

function ModulesPage() {
  const { catalog, academies } = Route.useLoaderData();
  const saveModule = useServerFn(setAcademyModule);
  const [academyId, setAcademyId] = useState(academies[0]?.id ?? "");
  const [features, setFeatures] = useState(academies[0]?.enabled_features ?? []);
  const [busyKey, setBusyKey] = useState(null);

  useEffect(() => {
    const a = academies.find((x) => x.id === academyId);
    setFeatures(a?.enabled_features ?? []);
  }, [academyId, academies]);

  const toggle = async (key, enabled) => {
    setBusyKey(key);
    try {
      const res = await saveModule({ data: { academyId, key, enabled } });
      setFeatures(res.enabled_features);
      toast.success("Module mis à jour");
    } catch (e) {
      toast.error(e?.message ?? "Modification impossible");
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-[24px] font-semibold tracking-tight">Modules et fonctionnalités</h1>
        <p className="mt-1 text-[13px] text-[var(--sa-muted)]">
          Catalogue des {catalog.length} modules proposés. Chaque module s'active ou se désactive académie par académie ;
          les dépendances techniques sont contrôlées côté serveur.
        </p>
      </div>

      {academies.length === 0 ? (
        <SaEmpty title="Aucune académie" hint="Créez une académie pour gérer ses modules." />
      ) : (
        <SaCard>
          <SaSectionTitle title="Activation par académie" subtitle="Les modifications sont enregistrées et journalisées" />
          <select value={academyId} onChange={(e) => setAcademyId(e.target.value)} className="sa-input !w-auto">
            {academies.map((a) => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </select>
          <div className="mt-4 grid gap-2 md:grid-cols-2">
            {catalog.map((mod) => {
              const on = features.includes(mod.key);
              const requiresLabels = (mod.requires ?? [])
                .map((r) => catalog.find((c) => c.key === r)?.label ?? r)
                .join(", ");
              return (
                <div
                  key={mod.key}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[var(--sa-border)] bg-[var(--sa-surface-2)] px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-[12.5px] font-medium">
                      <Boxes className="h-3.5 w-3.5 shrink-0 text-[var(--sa-primary-soft)]" />
                      {mod.label}
                    </p>
                    <p className="mt-0.5 line-clamp-1 text-[11px] text-[var(--sa-muted)]">{mod.description}</p>
                    {requiresLabels && (
                      <p className="mt-0.5 text-[10.5px] text-[var(--sa-warn)]">Nécessite : {requiresLabels}</p>
                    )}
                  </div>
                  <SaSwitch
                    checked={on}
                    disabled={busyKey === mod.key}
                    onChange={(next) => toggle(mod.key, next)}
                  />
                </div>
              );
            })}
          </div>
        </SaCard>
      )}

      <SaCard className="!p-0">
        <div className="p-4">
          <p className="text-[13px] font-semibold">Modules activés par académie</p>
          <p className="text-[11px] text-[var(--sa-muted)]">Vue d'ensemble en lecture seule.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-[12px]">
            <thead className="border-y border-[var(--sa-border)] text-[10.5px] uppercase tracking-wider text-[var(--sa-muted)]">
              <tr>
                <th className="px-4 py-2.5">Académie</th>
                <th className="px-4 py-2.5">Formule</th>
                <th className="px-4 py-2.5">Statut</th>
                <th className="px-4 py-2.5">Modules activés</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--sa-border)]">
              {academies.map((a) => (
                <tr key={a.id}>
                  <td className="px-4 py-2.5 font-medium">{a.name}</td>
                  <td className="px-4 py-2.5">{a.subscription_plan}</td>
                  <td className="px-4 py-2.5 text-[var(--sa-muted)]">{a.status}</td>
                  <td className="px-4 py-2.5 font-data">
                    {a.enabled_features.length} / {catalog.length}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SaCard>
    </div>
  );
}
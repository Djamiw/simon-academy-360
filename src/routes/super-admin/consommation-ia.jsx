import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Cpu, AlertTriangle, Bell, Power } from "lucide-react";
import { SaCard, SaSectionTitle } from "@/components/superadmin/SaCard";
import { getAiConsumptionAdmin, setAiQuota, updateAcademyAdmin } from "@/lib/superAdmin";
import { fcfa } from "@/lib/format";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/super-admin/consommation-ia")({
  loader: async () => getAiConsumptionAdmin(),
  head: () => ({ meta: [{ title: "Consommation IA — MentorIA" }] }),
  component: AiConsumptionPage,
});

function AiConsumptionPage() {
  const initial = Route.useLoaderData();
  const fetchAll = useServerFn(getAiConsumptionAdmin);
  const saveQuota = useServerFn(setAiQuota);
  const updateAcademy = useServerFn(updateAcademyAdmin);

  const [data, setData] = useState(initial);
  const [quotaDraft, setQuotaDraft] = useState({});
  const [busy, setBusy] = useState("");

  const refresh = async () => setData(await fetchAll());

  const usedTotal = data.rows.reduce((s, r) => s + r.used, 0);
  const quotaTotal = data.rows.reduce((s, r) => s + r.quota, 0);
  const percentTotal = quotaTotal ? Math.round((usedTotal / quotaTotal) * 100) : null;

  const applyQuota = async (row) => {
    const value = Number(quotaDraft[row.id] ?? row.quota);
    setBusy(row.id);
    try {
      await saveQuota({ data: { academyId: row.id, quota: value } });
      await refresh();
      toast.success("Quota mis à jour");
    } catch (e) {
      toast.error(e?.message ?? "Modification impossible");
    } finally {
      setBusy("");
    }
  };

  const toggleAiFeature = async (row, key) => {
    const features = row.features ?? [];
    const next = features.includes(key) ? features.filter((k) => k !== key) : [...features, key];
    setBusy(row.id);
    try {
      await updateAcademy({ data: { id: row.id, patch: { enabled_features: next } } });
      await refresh();
      toast.success(features.includes(key) ? "Fonctionnalité IA suspendue" : "Fonctionnalité IA réactivée");
    } catch (e) {
      toast.error(e?.message ?? "Action impossible");
    } finally {
      setBusy("");
    }
  };

  const tone = (p) => (p === null ? "bg-[var(--sa-border-strong)]" : p >= 90 ? "bg-[#EF4444]" : p >= 70 ? "bg-[#F59E0B]" : "bg-[#10B981]");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-[24px] font-semibold tracking-tight">Consommation IA</h1>
        <p className="mt-1 text-[13px] text-[var(--sa-muted)]">
          Supervision des quotas commerciaux définis par MentorIA, mesurés sur {data.monthLabel}. Les crédits techniques
          de la plateforme ne sont pas confondus avec ces quotas. Les conversations personnelles des étudiants ne sont
          jamais affichées ici.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <SaCard className="!p-4">
          <p className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-[var(--sa-muted)]"><Cpu className="h-3.5 w-3.5" /> Requêtes IA (mois)</p>
          <p className="mt-1.5 font-data text-[22px] font-semibold">{usedTotal}</p>
        </SaCard>
        <SaCard className="!p-4">
          <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--sa-muted)]">Quota cumulé</p>
          <p className="mt-1.5 font-data text-[22px] font-semibold">{quotaTotal}</p>
        </SaCard>
        <SaCard className="!p-4">
          <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--sa-muted)]">Utilisation globale</p>
          <p className="mt-1.5 font-data text-[22px] font-semibold">{percentTotal !== null ? `${percentTotal} %` : "—"}</p>
        </SaCard>
      </div>

      <SaCard>
        <SaSectionTitle
          title="Alertes configurables"
          subtitle="Seuils déclenchés lorsqu'une académie atteint le pourcentage de son quota"
        />
        <div className="flex flex-wrap items-center gap-2">
          {data.thresholds.map((t) => (
            <span key={t} className="inline-flex items-center gap-1.5 rounded-full border border-[var(--sa-border)] bg-[var(--sa-surface-2)] px-3 py-1 text-[11.5px]">
              <Bell className="h-3 w-3 text-[var(--sa-warn)]" /> {t} % du quota
            </span>
          ))}
          <span className="text-[11px] text-[var(--sa-muted)]">
            Seuils modifiables dans Paramètres généraux. Aucune notification externe n'est envoyée pour le moment.
          </span>
        </div>
        <p className="mt-3 text-[11.5px] text-[var(--sa-muted)]">
          Coût estimé : {data.costPerRequest > 0 ? `${fcfa(data.costPerRequest)} par requête` : "Non renseigné"}
          {data.costSource ? ` (source : ${data.costSource})` : " — renseignez un coût unitaire dans Paramètres généraux pour obtenir une estimation, distincte de la consommation mesurée."}
        </p>
      </SaCard>

      <div className="space-y-3">
        {data.rows.map((row) => {
          const over = row.percent !== null && row.percent >= 90;
          const warn = row.percent !== null && row.percent >= 70 && row.percent < 90;
          return (
            <SaCard key={row.id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold">{row.name}</p>
                  <p className="text-[11px] text-[var(--sa-muted)]">
                    {row.used} / {row.quota} requêtes ({row.percent !== null ? `${row.percent} %` : "quota non défini"})
                    {row.blocked > 0 ? ` · ${row.blocked} requête(s) bloquée(s) par le quota` : ""}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {over && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#EF4444]/15 px-2.5 py-1 text-[10.5px] font-semibold text-[#F87171]">
                      <AlertTriangle className="h-3 w-3" /> Seuil 90 % atteint
                    </span>
                  )}
                  {warn && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#F59E0B]/15 px-2.5 py-1 text-[10.5px] font-semibold text-[#FBBF24]">
                      <AlertTriangle className="h-3 w-3" /> Seuil 70 % atteint
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[var(--sa-surface-2)]">
                <div className={cn("h-full rounded-full transition-all", tone(row.percent))} style={{ width: `${Math.min(100, row.percent ?? 0)}%` }} />
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <p className="sa-label">Par fonctionnalité</p>
                  {Object.keys(row.byFeature).length === 0 ? (
                    <p className="text-[11.5px] text-[var(--sa-muted)]">Aucune donnée</p>
                  ) : (
                    <p className="text-[11.5px] text-[var(--sa-muted)]">
                      {Object.entries(row.byFeature).map(([k, v]) => `${k} : ${v}`).join(" · ")}
                    </p>
                  )}
                </div>
                <div>
                  <p className="sa-label">Par agent</p>
                  {Object.keys(row.byAgent).length === 0 ? (
                    <p className="text-[11.5px] text-[var(--sa-muted)]">Aucune donnée</p>
                  ) : (
                    <p className="text-[11.5px] text-[var(--sa-muted)]">
                      {Object.entries(row.byAgent).map(([k, v]) => `${k} : ${v}`).join(" · ")}
                    </p>
                  )}
                </div>
                <div>
                  <p className="sa-label">6 derniers mois</p>
                  <p className="text-[11.5px] text-[var(--sa-muted)]">
                    {row.monthly.map((m) => m.requetes).join(" · ")}
                  </p>
                </div>
                <div>
                  <p className="sa-label">Coût estimé</p>
                  <p className="text-[11.5px] text-[var(--sa-muted)]">
                    {row.cost_estimate !== null ? fcfa(row.cost_estimate) : "Non renseigné"}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-end gap-3 border-t border-[var(--sa-border)] pt-4">
                <div>
                  <label className="sa-label">Nouveau quota mensuel</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      value={quotaDraft[row.id] ?? row.quota}
                      onChange={(e) => setQuotaDraft((q) => ({ ...q, [row.id]: e.target.value }))}
                      className="sa-input !w-[120px]"
                    />
                    <button onClick={() => applyQuota(row)} disabled={busy === row.id} className="sa-btn sa-btn-ghost !py-1.5 !text-[11.5px]">
                      Enregistrer
                    </button>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {["mentor", "agents"].map((key) => {
                    const on = (row.features ?? []).includes(key);
                    return (
                      <button
                        key={key}
                        onClick={() => toggleAiFeature(row, key)}
                        disabled={busy === row.id}
                        className="sa-btn sa-btn-ghost !py-1.5 !text-[11.5px]"
                      >
                        <Power className="h-3.5 w-3.5" />
                        {on ? `Suspendre ${key === "mentor" ? "le mentor IA" : "les agents IA"}` : `Réactiver ${key === "mentor" ? "le mentor IA" : "les agents IA"}`}
                      </button>
                    );
                  })}
                </div>
              </div>
            </SaCard>
          );
        })}
      </div>
    </div>
  );
}
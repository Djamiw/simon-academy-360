import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Search, ScrollText } from "lucide-react";
import { SaCard, SaEmpty } from "@/components/superadmin/SaCard";
import { listActivityAdmin } from "@/lib/superAdmin";

export const Route = createFileRoute("/super-admin/journal")({
  loader: async () => listActivityAdmin({ data: { limit: 200 } }),
  head: () => ({ meta: [{ title: "Journal d'activité — MentorIA" }] }),
  component: ActivityPage,
});

const TARGETS = [
  { value: "", label: "Tous les types" },
  { value: "academy", label: "Académie" },
  { value: "subscription", label: "Abonnement" },
  { value: "plan", label: "Offre tarifaire" },
  { value: "quota", label: "Quota" },
  { value: "module", label: "Module" },
  { value: "settings", label: "Paramètres" },
  { value: "security", label: "Sécurité" },
];

function ActivityPage() {
  const { rows } = Route.useLoaderData();
  const [search, setSearch] = useState("");
  const [target, setTarget] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (target && r.target_type !== target) return false;
      if (!q) return true;
      return [r.action, r.details, r.academy_name, r.actor_email]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [rows, search, target]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-heading text-[24px] font-semibold tracking-tight">Journal d'activité</h1>
        <p className="mt-1 text-[13px] text-[var(--sa-muted)]">
          Opérations importantes réalisées dans la super administration : auteur, date, action et académie concernée.
          Aucun mot de passe, clé ou conversation privée n'est enregistré.
        </p>
      </div>

      <SaCard className="!p-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--sa-muted)]" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Rechercher…" className="sa-input !pl-8" />
          </div>
          <select value={target} onChange={(e) => setTarget(e.target.value)} className="sa-input !w-auto">
            {TARGETS.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
        </div>
      </SaCard>

      {filtered.length === 0 ? (
        <SaEmpty title="Aucune opération enregistrée" hint="Les actions réalisées dans la super administration apparaîtront ici." />
      ) : (
        <SaCard className="!p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-[12px]">
              <thead className="border-b border-[var(--sa-border)] text-[10.5px] uppercase tracking-wider text-[var(--sa-muted)]">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Auteur</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Académie</th>
                  <th className="px-4 py-3">Détails</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--sa-border)]">
                {filtered.map((r) => (
                  <tr key={r.id}>
                    <td className="whitespace-nowrap px-4 py-2.5 text-[var(--sa-muted)]">
                      {r.date
                        ? new Date(r.date).toLocaleString("fr-FR", {
                            day: "2-digit",
                            month: "2-digit",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                            timeZone: "Africa/Ouagadougou",
                          })
                        : "—"}
                    </td>
                    <td className="px-4 py-2.5 text-[var(--sa-muted)]">{r.actor_email || "—"}</td>
                    <td className="px-4 py-2.5 font-medium">{r.action}</td>
                    <td className="px-4 py-2.5">{r.academy_name || "—"}</td>
                    <td className="px-4 py-2.5 text-[var(--sa-muted)]">{r.details || "—"}</td>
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
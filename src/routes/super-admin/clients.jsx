import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Search, ExternalLink } from "lucide-react";
import { SaCard, SaEmpty, StatusBadge } from "@/components/superadmin/SaCard";
import { getClientsAdmin } from "@/lib/superAdminOps";
import { fcfa, shortDate } from "@/lib/format";

export const Route = createFileRoute("/super-admin/clients")({
  loader: async () => getClientsAdmin(),
  head: () => ({ meta: [{ title: "Mes clients — MentorIA" }] }),
  component: ClientsPage,
});

function ClientsPage() {
  const { clients } = Route.useLoaderData();
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter((c) =>
      [c.name, c.owner_name, c.owner_email, c.city, c.country]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
    );
  }, [clients, search]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-heading text-[24px] font-semibold tracking-tight">Mes clients</h1>
        <p className="mt-1 text-[13px] text-[var(--sa-muted)]">
          Coordonnées des responsables d'académie et état de leur abonnement. Les données privées des étudiants ne sont
          jamais affichées ici.
        </p>
      </div>

      <SaCard className="!p-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--sa-muted)]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher un client, un responsable, une ville…"
            className="sa-input !pl-8"
          />
        </div>
      </SaCard>

      {filtered.length === 0 ? (
        <SaEmpty title="Aucun client trouvé" hint="Les académies créées apparaîtront ici." />
      ) : (
        <SaCard className="!p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-left text-[12px]">
              <thead className="border-b border-[var(--sa-border)] text-[10.5px] uppercase tracking-wider text-[var(--sa-muted)]">
                <tr>
                  <th className="px-4 py-3">Académie</th>
                  <th className="px-4 py-3">Responsable</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">Localisation</th>
                  <th className="px-4 py-3">Formule</th>
                  <th className="px-4 py-3">Statut</th>
                  <th className="px-4 py-3">Étudiants</th>
                  <th className="px-4 py-3">MRR</th>
                  <th className="px-4 py-3">Échéance</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--sa-border)]">
                {filtered.map((c) => (
                  <tr key={c.id}>
                    <td className="px-4 py-2.5 font-medium">{c.name}</td>
                    <td className="px-4 py-2.5">{c.owner_name || "—"}</td>
                    <td className="px-4 py-2.5 text-[var(--sa-muted)]">
                      <span className="block">{c.owner_email || c.contact_email || "—"}</span>
                      {c.contact_phone && <span className="block text-[11px]">{c.contact_phone}</span>}
                    </td>
                    <td className="px-4 py-2.5 text-[var(--sa-muted)]">
                      {[c.city, c.country].filter(Boolean).join(", ") || "—"}
                    </td>
                    <td className="px-4 py-2.5">{c.plan_name}</td>
                    <td className="px-4 py-2.5"><StatusBadge status={c.status} /></td>
                    <td className="px-4 py-2.5 font-data">{c.students}</td>
                    <td className="px-4 py-2.5 font-data">{fcfa(c.mrr)}</td>
                    <td className="px-4 py-2.5 text-[var(--sa-muted)]">{shortDate(c.next_renewal_date)}</td>
                    <td className="px-4 py-2.5">
                      <Link
                        to="/super-admin/academies/$academyId"
                        params={{ academyId: c.id }}
                        preload={false}
                        className="inline-flex items-center gap-1 text-[11.5px] text-[var(--sa-primary-soft)] hover:underline"
                      >
                        Fiche <ExternalLink className="h-3 w-3" />
                      </Link>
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
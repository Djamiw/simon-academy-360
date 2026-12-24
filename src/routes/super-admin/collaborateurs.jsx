import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { SaCard, SaEmpty } from "@/components/superadmin/SaCard";
import { getCollaboratorsAdmin } from "@/lib/superAdminOps";
import { shortDate } from "@/lib/format";

export const Route = createFileRoute("/super-admin/collaborateurs")({
  loader: async () => getCollaboratorsAdmin(),
  head: () => ({ meta: [{ title: "Collaborateurs de la plateforme — MentorIA" }] }),
  component: CollaboratorsPage,
});

const ROLE_LABELS = {
  SUPER_ADMIN: "Super administrateur",
  ACADEMY_OWNER: "Responsable d'académie",
  ACADEMY_MANAGER: "Gestionnaire",
  TRAINER: "Formateur",
  SECRETARY: "Secrétariat",
  ACCOUNTANT: "Comptabilité",
  MARKETING_MANAGER: "Marketing",
  EVENT_MANAGER: "Événements",
  CHECKIN_AGENT: "Contrôle d'accès",
  STUDENT: "Étudiant",
};

function CollaboratorsPage() {
  const { rows, academies } = Route.useLoaderData();
  const [search, setSearch] = useState("");
  const [academy, setAcademy] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (academy && r.academy_id !== academy) return false;
      if (!q) return true;
      return [r.user_email, r.academy_role, r.academy_name].some((v) =>
        String(v).toLowerCase().includes(q)
      );
    });
  }, [rows, search, academy]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-heading text-[24px] font-semibold tracking-tight">Collaborateurs de la plateforme</h1>
        <p className="mt-1 text-[13px] text-[var(--sa-muted)]">
          Tous les comptes rattachés à une académie : responsable, formateurs, secrétariat, comptabilité, contrôle
          d'accès. {rows.length} appartenance(s) enregistrée(s).
        </p>
      </div>

      <SaCard className="!p-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--sa-muted)]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher un e-mail, un rôle…"
              className="sa-input !pl-8"
            />
          </div>
          <select value={academy} onChange={(e) => setAcademy(e.target.value)} className="sa-input !w-auto">
            <option value="">Toutes les académies</option>
            {academies.map((a) => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </select>
        </div>
      </SaCard>

      {filtered.length === 0 ? (
        <SaEmpty title="Aucun collaborateur trouvé" hint="Modifiez la recherche ou le filtre d'académie." />
      ) : (
        <SaCard className="!p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-[12px]">
              <thead className="border-b border-[var(--sa-border)] text-[10.5px] uppercase tracking-wider text-[var(--sa-muted)]">
                <tr>
                  <th className="px-4 py-3">Compte</th>
                  <th className="px-4 py-3">Académie</th>
                  <th className="px-4 py-3">Rôle</th>
                  <th className="px-4 py-3">Statut</th>
                  <th className="px-4 py-3">Depuis</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--sa-border)]">
                {filtered.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-2.5">{r.user_email || "—"}</td>
                    <td className="px-4 py-2.5 font-medium">{r.academy_name}</td>
                    <td className="px-4 py-2.5">{ROLE_LABELS[r.academy_role] ?? r.academy_role}</td>
                    <td className="px-4 py-2.5 text-[var(--sa-muted)]">{r.status}</td>
                    <td className="px-4 py-2.5 text-[var(--sa-muted)]">{shortDate(r.joined_at)}</td>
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
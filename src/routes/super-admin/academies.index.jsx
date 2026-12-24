import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  PlusCircle,
  Search,
  LayoutGrid,
  List,
  Eye,
  PauseCircle,
  PlayCircle,
  Archive,
  ArrowUpRight,
  Users,
  BookOpen,
  Cpu,
} from "lucide-react";
import { SaCard, SaEmpty, StatusBadge } from "@/components/superadmin/SaCard";
import { listAcademiesAdmin, setAcademyStatus } from "@/lib/superAdmin";
import { fcfa, shortDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/super-admin/academies/")({
  loader: async () => listAcademiesAdmin({ data: {} }),
  head: () => ({ meta: [{ title: "Mes académies — MentorIA" }] }),
  component: AcademiesPage,
});

function AcademiesPage() {
  const initial = Route.useLoaderData();
  const fetchList = useServerFn(listAcademiesAdmin);
  const changeStatus = useServerFn(setAcademyStatus);

  const [data, setData] = useState(initial);
  const [view, setView] = useState("cards");
  const [filters, setFilters] = useState({ search: "", country: "", status: "", plan: "", sort: "recent" });
  const [loading, setLoading] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const [busy, setBusy] = useState(false);

  const refresh = async (next = filters) => {
    setLoading(true);
    try {
      const res = await fetchList({ data: next });
      setData(res);
    } finally {
      setLoading(false);
    }
  };

  const update = (patch) => {
    const next = { ...filters, ...patch };
    setFilters(next);
    refresh(next);
  };

  const applyStatus = async () => {
    if (!confirm) return;
    setBusy(true);
    try {
      await changeStatus({ data: { id: confirm.academy.id, status: confirm.status } });
      setConfirm(null);
      await refresh();
    } finally {
      setBusy(false);
    }
  };

  const rows = data.rows;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-heading text-[24px] font-semibold tracking-tight">Mes académies</h1>
          <p className="mt-1 text-[13px] text-[var(--sa-muted)]">
            {rows.length} académie(s) affichée(s) sur {data.rows.length ? "l'ensemble des clientes" : "la plateforme"}.
          </p>
        </div>
        <Link to="/super-admin/creer-academie" preload={false} className="sa-btn sa-btn-primary">
          <PlusCircle className="h-4 w-4" /> Créer une nouvelle académie
        </Link>
      </div>

      <SaCard className="!p-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--sa-muted)]" />
            <input
              value={filters.search}
              onChange={(e) => update({ search: e.target.value })}
              placeholder="Rechercher par nom…"
              className="sa-input !pl-8"
            />
          </div>
          <select value={filters.country} onChange={(e) => update({ country: e.target.value })} className="sa-input !w-auto">
            <option value="">Tous les pays</option>
            {data.countries.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select value={filters.status} onChange={(e) => update({ status: e.target.value })} className="sa-input !w-auto">
            <option value="">Tous les statuts</option>
            {data.statuses.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select value={filters.plan} onChange={(e) => update({ plan: e.target.value })} className="sa-input !w-auto">
            <option value="">Toutes les formules</option>
            {data.plans.map((p) => (
              <option key={p.code} value={p.code}>{p.name}</option>
            ))}
          </select>
          <select value={filters.sort} onChange={(e) => update({ sort: e.target.value })} className="sa-input !w-auto">
            <option value="recent">Tri : plus récentes</option>
            <option value="ancien">Tri : plus anciennes</option>
            <option value="revenus">Tri : revenus</option>
            <option value="etudiants">Tri : étudiants</option>
          </select>
          <div className="flex items-center gap-1 rounded-xl border border-[var(--sa-border)] p-1">
            <button
              onClick={() => setView("cards")}
              className={cn("rounded-lg p-1.5", view === "cards" ? "bg-[var(--sa-primary)] text-white" : "text-[var(--sa-muted)]")}
              title="Vue en cartes"
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              onClick={() => setView("table")}
              className={cn("rounded-lg p-1.5", view === "table" ? "bg-[var(--sa-primary)] text-white" : "text-[var(--sa-muted)]")}
              title="Vue en tableau"
            >
              <List className="h-4 w-4" />
            </button>
          </div>
        </div>
      </SaCard>

      {loading && <p className="text-[12px] text-[var(--sa-muted)]">Chargement…</p>}

      {rows.length === 0 ? (
        <SaEmpty title="Aucune académie trouvée" hint="Modifiez vos filtres ou créez une nouvelle académie." />
      ) : view === "cards" ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {rows.map((a) => (
            <SaCard key={a.id} className="flex flex-col gap-4 transition-colors hover:border-[var(--sa-border-strong)]">
              <div className="flex items-start gap-3">
                {a.logo_url ? (
                  <img src={a.logo_url} alt="" className="h-10 w-10 rounded-xl object-cover" />
                ) : (
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--sa-primary)]/15 text-[13px] font-bold text-[var(--sa-primary-soft)]">
                    {a.name.slice(0, 1).toUpperCase()}
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13.5px] font-semibold">{a.name}</p>
                  <p className="truncate text-[11px] text-[var(--sa-muted)]">
                    {a.owner_name || "Responsable non défini"} · {[a.city, a.country].filter(Boolean).join(", ") || "Localisation non renseignée"}
                  </p>
                </div>
                <StatusBadge status={a.status} />
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg bg-[var(--sa-surface-2)] py-2">
                  <p className="font-data text-[14px] font-semibold">{a.students}</p>
                  <p className="text-[9.5px] uppercase tracking-wider text-[var(--sa-muted)]">Étudiants</p>
                </div>
                <div className="rounded-lg bg-[var(--sa-surface-2)] py-2">
                  <p className="font-data text-[14px] font-semibold">{a.collaborators}</p>
                  <p className="text-[9.5px] uppercase tracking-wider text-[var(--sa-muted)]">Collab.</p>
                </div>
                <div className="rounded-lg bg-[var(--sa-surface-2)] py-2">
                  <p className="font-data text-[14px] font-semibold">{a.courses}</p>
                  <p className="text-[9.5px] uppercase tracking-wider text-[var(--sa-muted)]">Formations</p>
                </div>
              </div>

              <div className="space-y-1 text-[11.5px] text-[var(--sa-muted)]">
                <p>Formule : <span className="font-medium text-[var(--sa-text)]">{a.plan_name}</span></p>
                <p>Domaine : <span className="font-medium text-[var(--sa-text)]">{a.custom_domain || `/${a.slug}`}</span></p>
                <p>IA : <span className="font-medium text-[var(--sa-text)]">{a.ai_used}</span> / {a.ai_quota || "—"}</p>
                <p>Renouvellement : <span className="font-medium text-[var(--sa-text)]">{shortDate(a.renewal_date || a.trial_end_date)}</span></p>
              </div>

              <div className="mt-auto flex flex-wrap items-center gap-2">
                <Link to="/super-admin/academies/$academyId" params={{ academyId: a.id }} preload={false} className="sa-btn sa-btn-ghost flex-1 !py-1.5 !text-[11.5px]">
                  <Eye className="h-3.5 w-3.5" /> Détails
                </Link>
                {a.status === "active" && (
                  <button onClick={() => setConfirm({ academy: a, status: "suspendue" })} className="sa-btn sa-btn-ghost !py-1.5" title="Suspendre">
                    <PauseCircle className="h-3.5 w-3.5" />
                  </button>
                )}
                {["suspendue", "essai", "configuration"].includes(a.status) && (
                  <button onClick={() => setConfirm({ academy: a, status: "active" })} className="sa-btn sa-btn-ghost !py-1.5" title="Activer">
                    <PlayCircle className="h-3.5 w-3.5" />
                  </button>
                )}
                {!["archivée"].includes(a.status) && (
                  <button onClick={() => setConfirm({ academy: a, status: "archivée" })} className="sa-btn sa-btn-ghost !py-1.5" title="Archiver">
                    <Archive className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </SaCard>
          ))}
        </div>
      ) : (
        <SaCard className="overflow-x-auto !p-0">
          <table className="w-full min-w-[900px] text-left text-[12px]">
            <thead className="border-b border-[var(--sa-border)] text-[10.5px] uppercase tracking-wider text-[var(--sa-muted)]">
              <tr>
                <th className="px-4 py-3">Académie</th>
                <th className="px-4 py-3">Responsable</th>
                <th className="px-4 py-3">Localisation</th>
                <th className="px-4 py-3">Formule</th>
                <th className="px-4 py-3">Étudiants</th>
                <th className="px-4 py-3">Collaborateurs</th>
                <th className="px-4 py-3">Formations</th>
                <th className="px-4 py-3">IA</th>
                <th className="px-4 py-3">Renouvellement</th>
                <th className="px-4 py-3">Statut</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--sa-border)]">
              {rows.map((a) => (
                <tr key={a.id} className="hover:bg-[var(--sa-surface-2)]/50">
                  <td className="px-4 py-3 font-medium">{a.name}</td>
                  <td className="px-4 py-3 text-[var(--sa-muted)]">{a.owner_name || "—"}</td>
                  <td className="px-4 py-3 text-[var(--sa-muted)]">{[a.city, a.country].filter(Boolean).join(", ") || "—"}</td>
                  <td className="px-4 py-3">{a.plan_name}</td>
                  <td className="px-4 py-3 font-data">{a.students}</td>
                  <td className="px-4 py-3 font-data">{a.collaborators}</td>
                  <td className="px-4 py-3 font-data">{a.courses}</td>
                  <td className="px-4 py-3 font-data">{a.ai_used}/{a.ai_quota || "—"}</td>
                  <td className="px-4 py-3 text-[var(--sa-muted)]">{shortDate(a.renewal_date || a.trial_end_date)}</td>
                  <td className="px-4 py-3"><StatusBadge status={a.status} /></td>
                  <td className="px-4 py-3">
                    <Link to="/super-admin/academies/$academyId" params={{ academyId: a.id }} preload={false} className="inline-flex items-center gap-1 text-[var(--sa-primary-soft)] hover:underline">
                      Ouvrir <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </SaCard>
      )}

      {confirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4">
          <div className="sa-card w-full max-w-sm p-6">
            <h3 className="font-heading text-[17px] font-semibold">
              {confirm.status === "suspendue" ? "Suspendre l'académie ?" : confirm.status === "archivée" ? "Archiver l'académie ?" : "Activer l'académie ?"}
            </h3>
            <p className="mt-2 text-[12.5px] leading-relaxed text-[var(--sa-muted)]">
              {confirm.status === "suspendue"
                ? `L'académie « ${confirm.academy.name} » ne sera plus accessible publiquement jusqu'à sa réactivation. Aucune donnée n'est supprimée.`
                : confirm.status === "archivée"
                  ? `L'académie « ${confirm.academy.name} » sera archivée. Elle pourra être réactivée plus tard ; aucune suppression définitive n'est effectuée.`
                  : `L'académie « ${confirm.academy.name} » deviendra publique via /a/${confirm.academy.slug}.`}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button onClick={() => setConfirm(null)} className="sa-btn sa-btn-ghost">Annuler</button>
              <button
                disabled={busy}
                onClick={applyStatus}
                className={cn("sa-btn", confirm.status === "active" ? "sa-btn-primary" : "sa-btn-danger")}
              >
                {busy ? "Traitement…" : "Confirmer"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
import { useState } from "react";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { LifeBuoy, Plus, ChevronDown, ChevronUp, Send } from "lucide-react";
import { SaCard, SaEmpty, SaSectionTitle } from "@/components/superadmin/SaCard";
import { TInput, TArea, TSelect } from "@/components/superadmin/fields";
import { createTicketAdmin, getTicketsAdmin, replyTicketAdmin, updateTicketAdmin } from "@/lib/superAdminOps";
import { shortDate } from "@/lib/format";

export const Route = createFileRoute("/super-admin/tickets")({
  loader: async () => getTicketsAdmin(),
  head: () => ({ meta: [{ title: "Assistance et tickets — MentorIA" }] }),
  component: TicketsPage,
});

const STATUSES = [
  { value: "nouveau", label: "Nouveau" },
  { value: "en_cours", label: "En cours" },
  { value: "en_attente", label: "En attente" },
  { value: "resolu", label: "Résolu" },
  { value: "ferme", label: "Fermé" },
];
const CATEGORIES = [
  { value: "technique", label: "Technique" },
  { value: "facturation", label: "Facturation" },
  { value: "pédagogie", label: "Pédagogie" },
  { value: "commercial", label: "Commercial" },
  { value: "autre", label: "Autre" },
];
const PRIORITIES = [
  { value: "basse", label: "Basse" },
  { value: "normale", label: "Normale" },
  { value: "haute", label: "Haute" },
  { value: "urgente", label: "Urgente" },
];
const STATUS_CLS = {
  nouveau: "bg-blue-500/15 text-blue-400",
  en_cours: "bg-amber-500/15 text-amber-400",
  en_attente: "bg-violet-500/15 text-violet-400",
  resolu: "bg-emerald-500/15 text-emerald-400",
  ferme: "bg-slate-500/15 text-slate-400",
};
const PRIORITY_CLS = {
  basse: "text-slate-400",
  normale: "text-blue-400",
  haute: "text-amber-400",
  urgente: "text-red-400",
};
const statusLabel = (v) => STATUSES.find((s) => s.value === v)?.label ?? v;

function TicketsPage() {
  const { tickets, academies } = Route.useLoaderData();
  const router = useRouter();
  const createTicket = useServerFn(createTicketAdmin);
  const updateTicket = useServerFn(updateTicketAdmin);
  const replyTicket = useServerFn(replyTicketAdmin);

  const [form, setForm] = useState({
    academyId: academies[0]?.id ?? "",
    requester_name: "",
    requester_email: "",
    subject: "",
    description: "",
    category: "technique",
    priority: "normale",
  });
  const [saving, setSaving] = useState(false);
  const [openId, setOpenId] = useState(null);
  const [reply, setReply] = useState("");

  const submit = async () => {
    if (!form.academyId || !form.subject || !form.requester_email) {
      toast.error("Académie, objet et e-mail du demandeur obligatoires");
      return;
    }
    setSaving(true);
    try {
      await createTicket({ data: form });
      setForm((f) => ({ ...f, requester_name: "", requester_email: "", subject: "", description: "" }));
      await router.invalidate();
      toast.success("Ticket créé");
    } catch (e) {
      toast.error(e?.message ?? "Création impossible");
    } finally {
      setSaving(false);
    }
  };

  const changeStatus = async (id, status) => {
    try {
      await updateTicket({ data: { id, status } });
      await router.invalidate();
    } catch (e) {
      toast.error(e?.message ?? "Modification impossible");
    }
  };

  const sendReply = async (id) => {
    if (!reply.trim()) return;
    try {
      await replyTicket({ data: { id, message: reply.trim() } });
      setReply("");
      await router.invalidate();
      toast.success("Réponse enregistrée");
    } catch (e) {
      toast.error(e?.message ?? "Réponse impossible");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-[24px] font-semibold tracking-tight">Assistance et tickets</h1>
        <p className="mt-1 text-[13px] text-[var(--sa-muted)]">
          Suivi des demandes d'assistance des académies. Aucune notification externe n'est envoyée : les réponses sont
          consignées dans le ticket.
        </p>
      </div>

      <SaCard>
        <SaSectionTitle title="Ouvrir un ticket" subtitle="Demande reçue d'un responsable d'académie" />
        {academies.length === 0 ? (
          <p className="text-[12px] text-[var(--sa-muted)]">Créez d'abord une académie.</p>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <TSelect
                label="Académie concernée"
                value={form.academyId}
                onChange={(v) => setForm((f) => ({ ...f, academyId: v }))}
                options={academies.map((a) => ({ value: a.id, label: a.name }))}
              />
              <TInput label="Demandeur" value={form.requester_name} onChange={(v) => setForm((f) => ({ ...f, requester_name: v }))} />
              <TInput label="E-mail du demandeur" type="email" value={form.requester_email} onChange={(v) => setForm((f) => ({ ...f, requester_email: v }))} />
              <TInput label="Objet" value={form.subject} onChange={(v) => setForm((f) => ({ ...f, subject: v }))} />
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <TSelect label="Catégorie" value={form.category} onChange={(v) => setForm((f) => ({ ...f, category: v }))} options={CATEGORIES} />
              <TSelect label="Priorité" value={form.priority} onChange={(v) => setForm((f) => ({ ...f, priority: v }))} options={PRIORITIES} />
              <div className="sm:col-span-2">
                <TArea label="Description" value={form.description} onChange={(v) => setForm((f) => ({ ...f, description: v }))} rows={2} />
              </div>
            </div>
            <div className="mt-4 flex justify-end">
              <button onClick={submit} disabled={saving} className="sa-btn sa-btn-primary">
                <Plus className="h-4 w-4" /> {saving ? "Création…" : "Créer le ticket"}
              </button>
            </div>
          </>
        )}
      </SaCard>

      {tickets.length === 0 ? (
        <SaEmpty title="Aucun ticket" hint="Les demandes d'assistance apparaîtront ici." />
      ) : (
        <SaCard className="!p-0">
          <div className="divide-y divide-[var(--sa-border)]">
            {tickets.map((t) => {
              const open = openId === t.id;
              return (
                <div key={t.id}>
                  <div className="flex flex-wrap items-center gap-3 px-4 py-3">
                    <button
                      onClick={() => setOpenId(open ? null : t.id)}
                      className="flex min-w-0 flex-1 items-center gap-3 text-left"
                    >
                      <LifeBuoy className="h-4 w-4 shrink-0 text-[var(--sa-primary-soft)]" />
                      <div className="min-w-0">
                        <p className="truncate text-[12.5px] font-medium">{t.subject}</p>
                        <p className="text-[11px] text-[var(--sa-muted)]">
                          {t.academy_name || "—"} · {t.requester_email || "—"} · {shortDate(t.date)} ·{" "}
                          <span className={PRIORITY_CLS[t.priority] ?? ""}>{t.priority}</span>
                        </p>
                      </div>
                    </button>
                    <select
                      value={t.status}
                      onChange={(e) => changeStatus(t.id, e.target.value)}
                      className={`rounded-full border-0 px-2.5 py-1 text-[10.5px] font-semibold ${STATUS_CLS[t.status] ?? "bg-slate-500/15 text-slate-400"}`}
                    >
                      {STATUSES.map((s) => (
                        <option key={s.value} value={s.value} className="bg-[var(--sa-surface)] text-[var(--sa-text)]">
                          {s.label}
                        </option>
                      ))}
                    </select>
                    <button onClick={() => setOpenId(open ? null : t.id)} className="text-[var(--sa-muted)]">
                      {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </button>
                  </div>

                  {open && (
                    <div className="border-t border-[var(--sa-border)] bg-[var(--sa-surface-2)] px-4 py-4">
                      <p className="text-[12px] leading-relaxed">{t.description || "Aucune description."}</p>
                      {(t.replies ?? []).length > 0 && (
                        <ul className="mt-4 space-y-2">
                          {t.replies.map((r, i) => (
                            <li key={i} className="rounded-xl border border-[var(--sa-border)] bg-[var(--sa-surface)] px-3 py-2 text-[12px]">
                              <p className="text-[10.5px] text-[var(--sa-muted)]">
                                {r.author} · {shortDate(r.at)}
                              </p>
                              <p className="mt-0.5">{r.message}</p>
                            </li>
                          ))}
                        </ul>
                      )}
                      <div className="mt-4 flex items-end gap-2">
                        <div className="flex-1">
                          <textarea
                            value={openId === t.id ? reply : ""}
                            onChange={(e) => setReply(e.target.value)}
                            rows={2}
                            placeholder="Ajouter une réponse interne…"
                            className="sa-input resize-y"
                          />
                        </div>
                        <button onClick={() => sendReply(t.id)} className="sa-btn sa-btn-primary">
                          <Send className="h-3.5 w-3.5" /> Répondre
                        </button>
                      </div>
                      <p className="mt-2 text-[10.5px] text-[var(--sa-muted)]">
                        Statut : {statusLabel(t.status)}
                        {t.assignee ? ` · Responsable : ${t.assignee}` : ""}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </SaCard>
      )}
    </div>
  );
}
import { useState } from "react";
import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Users, Award, Send, X, AlertTriangle, CheckCircle2 } from "lucide-react";
import { getStudioFollowUp, prepareFollowUp } from "@/lib/studio";
import { shortDate, initials } from "@/lib/format";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { TArea, inputCls } from "@/components/studio/Fields";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/studio/suivi")({
  validateSearch: (s) => ({ courseId: typeof s.courseId === "string" ? s.courseId : undefined }),
  loaderDeps: ({ search }) => ({ courseId: search.courseId }),
  loader: async ({ deps }) => getStudioFollowUp({ data: deps.courseId ? { courseId: deps.courseId } : {} }),
  component: StudioFollowUp,
  head: () => ({ meta: [{ title: "Suivi pédagogique — Studio pédagogique" }] }),
});

function StudioFollowUp() {
  const { courses, learners, followUps } = Route.useLoaderData();
  const search = Route.useSearch();
  const navigate = useNavigate();
  const router = useRouter();
  const prepare = useServerFn(prepareFollowUp);

  const [progressFilter, setProgressFilter] = useState("tous");
  const [selected, setSelected] = useState(null);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  const visible = learners.filter((l) => {
    if (progressFilter === "inactifs") return l.inactive;
    if (progressFilter === "0-25") return l.progress < 25;
    if (progressFilter === "25-75") return l.progress >= 25 && l.progress < 75;
    if (progressFilter === "75-100") return l.progress >= 75 && l.progress < 100;
    if (progressFilter === "termine") return l.progress >= 100 || l.status === "terminé";
    return true;
  });

  const openLearner = (l) => {
    setSelected(l);
    setMessage(
      `Bonjour ${l.name},\n\nJe reviens vers vous au sujet de votre formation « ${l.courseTitle} ». ` +
        `Vous en êtes à ${l.progress} %${l.completedLessons != null ? ` (${l.completedLessons} leçon(s) sur ${l.totalLessons})` : ""}. ` +
        `Reprenez quand vous le souhaitez : chaque étape compte.\n\nBien à vous`
    );
  };

  const saveFollowUp = async () => {
    if (!selected || message.trim().length < 4) return;
    setSending(true);
    try {
      await prepare({
        data: {
          courseId: selected.courseId,
          studentEmail: selected.email,
          studentName: selected.name,
          message: message.trim(),
        },
      });
      toast.success("Relance préparée (aucun message envoyé automatiquement)");
      setSelected(null);
      await router.invalidate();
    } catch (e) {
      toast.error(e?.message ?? "Enregistrement impossible");
    } finally {
      setSending(false);
    }
  };

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <select
          value={search.courseId ?? ""}
          onChange={(e) =>
            navigate({ to: "/studio/suivi", search: e.target.value ? { courseId: e.target.value } : {} })
          }
          className="rounded-xl border border-white/10 bg-forest-900/70 px-3 py-2 text-[12px] text-ivory"
        >
          <option value="">Toutes les formations</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>{c.title}</option>
          ))}
        </select>
        <div className="flex flex-wrap gap-1.5">
          {[
            { value: "tous", label: "Tous" },
            { value: "inactifs", label: "Inactifs" },
            { value: "0-25", label: "0–25 %" },
            { value: "25-75", label: "25–75 %" },
            { value: "75-100", label: "75–100 %" },
            { value: "termine", label: "Terminé" },
          ].map((f) => (
            <button
              key={f.value}
              onClick={() => setProgressFilter(f.value)}
              className={cn(
                "rounded-full px-3 py-1.5 text-[11px] font-medium transition-colors",
                progressFilter === f.value ? "bg-gold/15 text-gold" : "text-mist/50 hover:text-ivory"
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="mt-6 rounded-3xl border border-dashed border-white/15 p-12 text-center">
          <Users className="mx-auto h-6 w-6 text-gold/60" />
          <p className="mt-4 font-display text-lg text-ivory">Aucun apprenant dans cette vue</p>
          <p className="mt-2 text-[12.5px] text-mist/45">
            Les étudiants apparaîtront ici dès qu'ils seront inscrits à une formation.
          </p>
        </div>
      ) : (
        <div className="mt-4 overflow-hidden rounded-2xl border border-white/10 bg-forest-900/50">
          <div className="hidden grid-cols-[1.4fr_1.2fr_1fr_1fr_auto] gap-3 border-b border-white/10 px-4 py-2.5 text-[10px] uppercase tracking-[0.14em] text-mist/40 lg:grid">
            <span>Apprenant</span>
            <span>Formation</span>
            <span>Progression</span>
            <span>Dernière activité</span>
            <span />
          </div>
          <div className="divide-y divide-white/[0.06]">
            {visible.map((l) => (
              <div key={l.id} className="grid gap-2 px-4 py-3 lg:grid-cols-[1.4fr_1.2fr_1fr_1fr_auto] lg:items-center lg:gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gold/15 text-[10.5px] font-bold text-gold">
                    {initials(l.name)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[12.5px] text-ivory">{l.name}</p>
                    <p className="truncate text-[10.5px] text-mist/40">{l.email}</p>
                  </div>
                </div>
                <p className="truncate text-[11.5px] text-mist/60">{l.courseTitle}</p>
                <div>
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 w-24 overflow-hidden rounded-full bg-white/10">
                      <div className="h-full rounded-full bg-gold" style={{ width: `${l.progress}%` }} />
                    </div>
                    <span className="font-data text-[11px] text-gold">{l.progress} %</span>
                  </div>
                  <p className="mt-1 text-[10px] text-mist/35">
                    {l.completedLessons}/{l.totalLessons} leçon(s)
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 text-[10.5px]">
                  <span className="text-mist/45">{shortDate(l.lastActivity)}</span>
                  {l.inactive && (
                    <span className="flex items-center gap-1 rounded-full bg-amber-400/10 px-2 py-0.5 text-amber-300">
                      <AlertTriangle className="h-2.5 w-2.5" /> Inactif
                    </span>
                  )}
                  {l.certificate && (
                    <span className="flex items-center gap-1 rounded-full bg-emerald-400/10 px-2 py-0.5 text-emerald-300">
                      <Award className="h-2.5 w-2.5" /> Certifié
                    </span>
                  )}
                </div>
                <button
                  onClick={() => openLearner(l)}
                  className="justify-self-start rounded-full border border-white/15 px-3 py-1.5 text-[11px] text-ivory hover:border-gold/40 hover:text-gold"
                >
                  Fiche
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {followUps.length > 0 && (
        <div className="mt-6 rounded-2xl border border-white/10 bg-forest-900/50 p-5">
          <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-mist/45">
            <Send className="h-3.5 w-3.5 text-gold" /> Relances préparées
          </p>
          <div className="mt-3 space-y-2">
            {followUps.map((f) => (
              <div key={f.id} className="rounded-xl border border-white/[0.07] px-3 py-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[12px] text-ivory">
                    {f.student_name} <span className="text-mist/40">· {f.course_title || "—"}</span>
                  </p>
                  <span className="text-[10px] text-mist/35">{shortDate(f.created_date)}</span>
                </div>
                <p className="mt-1.5 whitespace-pre-wrap text-[11.5px] leading-relaxed text-mist/55">{f.message}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {selected && (
        <Dialog open onOpenChange={(open) => !open && setSelected(null)}>
          <DialogContent className="max-h-[92vh] max-w-lg overflow-y-auto border-white/10 bg-forest-900 text-ivory">
            <DialogHeader>
              <DialogTitle className="font-display text-lg text-ivory">Fiche pédagogique</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gold/15 text-[13px] font-bold text-gold">
                  {initials(selected.name)}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[13.5px] font-semibold text-ivory">{selected.name}</p>
                  <p className="truncate text-[11px] text-mist/45">{selected.email}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 text-[11.5px]">
                <Info label="Formation" value={selected.courseTitle} />
                <Info label="Statut" value={selected.status} />
                <Info label="Progression" value={`${selected.progress} %`} />
                <Info label="Leçons terminées" value={`${selected.completedLessons}/${selected.totalLessons}`} />
                <Info label="Dernière activité" value={shortDate(selected.lastActivity)} />
                <Info
                  label="Certificat"
                  value={selected.certificate ? `${selected.certificate.code}` : "Non délivré"}
                />
              </div>
              {selected.certificate && (
                <p className="flex items-center gap-1.5 text-[11.5px] text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Certificat délivré le {shortDate(selected.certificate.issued_date)}
                </p>
              )}
              <div className="border-t border-white/10 pt-4">
                <p className="mb-2 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-gold/70">
                  Préparer une relance
                </p>
                <TArea value={message} onChange={setMessage} rows={7} />
                <p className="mt-1.5 text-[10.5px] text-mist/40">
                  La relance est enregistrée pour vous. Aucun message n'est envoyé automatiquement.
                </p>
                <div className="mt-3 flex justify-end gap-2">
                  <button onClick={() => setSelected(null)} className="rounded-full border border-white/15 px-4 py-2 text-[11.5px] text-mist/70">
                    Fermer
                  </button>
                  <button
                    onClick={saveFollowUp}
                    disabled={sending}
                    className="rounded-full bg-gold px-4 py-2 text-[11.5px] font-semibold text-forest-950 disabled:opacity-50"
                  >
                    {sending ? "Enregistrement…" : "Enregistrer la relance"}
                  </button>
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

function Info({ label, value }) {
  return (
    <div className="rounded-xl border border-white/[0.07] px-3 py-2">
      <p className="text-[9.5px] uppercase tracking-[0.14em] text-mist/40">{label}</p>
      <p className="mt-0.5 truncate text-ivory">{value}</p>
    </div>
  );
}
import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Home, Sparkles, Ticket, Wallet, Users, ScanLine } from "lucide-react";
import AppShell from "@/components/app/AppShell";
import CoachDashboard from "@/components/coach/CoachDashboard";
import AgentGrid from "@/components/coach/AgentGrid";
import { DEMO_COACH } from "@/lib/demoData";
import { getAgents } from "@/lib/publicQueries";
import { fcfa } from "@/lib/format";

export const Route = createFileRoute("/demo/coach")({
  ssr: false,
  loader: async () => getAgents(),
  component: DemoCoach,
  head: () => ({ meta: [{ title: "Espace coach — démonstration" }] }),
});

const scrollTo = (id) => {
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
};

const NAV = [
  { label: "Pilotage", icon: Home, anchor: true, onClick: () => scrollTo("pilotage"), exact: true },
  { label: "Mes collaborateurs IA", icon: Sparkles, anchor: true, onClick: () => scrollTo("agents"), short: "Agents IA" },
  { label: "Billetterie", icon: Ticket, anchor: true, onClick: () => scrollTo("billetterie") },
  { label: "Finances", icon: Wallet, anchor: true, onClick: () => scrollTo("finances") },
  { label: "Prospects", icon: Users, anchor: true, onClick: () => scrollTo("prospects") },
];

const DEMO_DELIVERABLE = `DOSSIER — CONFÉRENCE ENTREPRENEURIAT (500 personnes, Ouagadougou)

1. Concept et programme
• Matinée : « De l'idée au premier client » — 3 ateliers pratiques en petits groupes.
• Après-midi : table ronde entrepreneurs locaux + plan d'action individuel.
• Clôture : engagement écrit sur 30 jours.

2. Budget prévisionnel
• Salle et logistique : 1 200 000 FCFA
• Son, lumière, captation : 650 000 FCFA
• Communication et impression : 480 000 FCFA
• Restauration VIP/Prestige : 720 000 FCFA
• Total : 3 050 000 FCFA

3. Billetterie proposée
• Étudiant 5 000 FCFA (150 places) · Standard 10 000 FCFA (220)
• VIP 25 000 FCFA (100) · Prestige 50 000 FCFA (30)
• Recette cible : 4 850 000 FCFA

4. Tâches et calendrier
• Semaine 1 : salle confirmée, affiche validée, billetterie ouverte.
• Semaine 2 : 3 publications par semaine, relance des prospects entreprises.
• Semaine 3 : répétition logistique, brief intervenants, J-1 rappels.

Points à valider
• Le budget salle correspond-il à vos tarifs négociés ?
• Faut-il un tarif en ligne à 3 000 FCFA ?
• Qui valide les visuels avant publication ?`;

function DemoCoach() {
  const { agents } = Route.useLoaderData();
  const [code, setCode] = useState("");
  const [check, setCheck] = useState(null);

  const verify = () => {
    if (!code.trim()) return;
    if (code.trim().toUpperCase() === "TKT-1A9C-5D4F") {
      setCheck({ result: "déjà utilisé", name: "Boukary Sawadogo" });
    } else if (code.trim().length >= 8) {
      setCheck({ result: "validé", name: "Participant vérifié" });
    } else {
      setCheck({ result: "introuvable" });
    }
  };

  return (
    <AppShell nav={NAV} demo accentLabel="Démo" user={{ name: "Coach Simon", role: "Coach principal" }}>
      <div id="pilotage">
        <CoachDashboard data={DEMO_COACH} demo />
      </div>

      <section id="agents" className="mx-auto mt-12 max-w-[1180px] px-4 sm:px-8">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="font-display text-xl text-ivory">Mes collaborateurs IA</h2>
            <p className="mt-1 text-[12.5px] text-mist/50">
              Dix agents spécialisés, coordonnés par un orchestrateur. Toute action sensible reste
              soumise à votre validation.
            </p>
          </div>
        </div>
        <div className="mt-5">
          <AgentGrid
            agents={agents}
            demo
            onRun={async () => ({ deliverable: DEMO_DELIVERABLE })}
          />
        </div>
      </section>

      <section id="billetterie" className="mx-auto mt-12 max-w-[1180px] px-4 sm:px-8">
        <h2 className="font-display text-xl text-ivory">Contrôle des billets</h2>
        <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_1fr]">
          <div className="rounded-2xl border border-white/10 bg-forest-900/50 p-5">
            <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-gold/70">
              <ScanLine className="h-4 w-4" /> Vérifier un billet
            </p>
            <div className="mt-3 flex gap-2">
              <input
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="TKT-XXXX-XXXX"
                className="flex-1 rounded-xl border border-white/15 bg-forest-950/60 px-3.5 py-2.5 font-mono text-[12.5px] uppercase text-ivory placeholder:text-mist/30 focus:border-gold/50 focus:outline-none"
              />
              <button onClick={verify} className="rounded-xl bg-gold px-4 text-[12.5px] font-semibold text-forest-950">
                Vérifier
              </button>
            </div>
            <p className="mt-2 text-[10.5px] text-mist/35">
              Démonstration simulée — essayez TKT-1A9C-5D4F pour voir la détection d'un billet déjà
              utilisé. Le contrôle réel se fait dans l'espace coach, page « Contrôle des billets ».
            </p>
            {check && (
              <div
                className={
                  check.result === "validé"
                    ? "mt-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-[12.5px] text-emerald-200"
                    : "mt-4 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-[12.5px] text-red-200"
                }
              >
                Billet {check.result}
                {check.name ? ` — ${check.name}` : ""}
              </div>
            )}
          </div>
          <div className="rounded-2xl border border-white/10 bg-forest-900/50 p-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-mist/45">Dernières réservations</p>
            <div className="mt-3 space-y-2.5">
              {DEMO_COACH.reservations.map((r) => (
                <div key={r.id} className="flex items-center justify-between gap-3 border-b border-white/5 pb-2 last:border-0">
                  <div className="min-w-0">
                    <p className="truncate text-[12.5px] text-ivory">{r.participant_name}</p>
                    <p className="text-[10.5px] text-mist/40">{r.tier_name} × {r.quantity} · {fcfa(r.amount_fcfa)}</p>
                  </div>
                  <span className="shrink-0 rounded-full border border-white/15 px-2 py-0.5 text-[10px] text-mist/60">
                    {r.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="finances" className="mx-auto mt-12 max-w-[1180px] px-4 sm:px-8">
        <h2 className="font-display text-xl text-ivory">Finances</h2>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-forest-900/50 p-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-mist/45">Dépenses du mois</p>
            <div className="mt-3 space-y-2">
              {DEMO_COACH.expenses.map((e) => (
                <div key={e.id} className="flex items-center justify-between text-[12.5px]">
                  <span className="text-mist/65">{e.label}</span>
                  <span className="font-data text-ivory">{fcfa(e.amount_fcfa)}</span>
                </div>
              ))}
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-[12.5px]">
              <span className="text-mist/45">Solde du mois</span>
              <span className="font-data font-semibold text-gold">
                {fcfa(DEMO_COACH.stats.revenue_month - DEMO_COACH.stats.expenses_month)}
              </span>
            </div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-forest-900/50 p-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-mist/45">Créances</p>
            <p className="mt-2 font-data text-xl font-semibold text-gold">{fcfa(DEMO_COACH.stats.pending_payments)}</p>
            <p className="mt-1 text-[11.5px] text-mist/45">4 factures échues · 2 paiements échelonnés en cours</p>
            <div className="mt-4 space-y-2">
              {DEMO_COACH.leads.slice(0, 3).map((l) => (
                <div key={l.id} className="flex items-center justify-between text-[12px]">
                  <span className="text-mist/65">{l.name}</span>
                  <span className="font-data text-mist/50">{fcfa(l.value_fcfa)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="prospects" className="mx-auto mt-12 max-w-[1180px] px-4 pb-6 sm:px-8">
        <h2 className="font-display text-xl text-ivory">Prospects & rendez-vous</h2>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-forest-900/50 p-5">
            {DEMO_COACH.leads.map((l) => (
              <div key={l.id} className="flex items-center justify-between gap-3 border-b border-white/5 py-2 last:border-0">
                <div className="min-w-0">
                  <p className="truncate text-[12.5px] text-ivory">{l.name}</p>
                  <p className="truncate text-[10.5px] text-mist/40">{l.interest}</p>
                </div>
                <span className="shrink-0 rounded-full border border-white/15 px-2 py-0.5 text-[10px] text-mist/60">{l.status}</span>
              </div>
            ))}
          </div>
          <div className="rounded-2xl border border-white/10 bg-forest-900/50 p-5">
            {DEMO_COACH.appointments.map((a) => (
              <div key={a.id} className="flex items-center justify-between gap-3 border-b border-white/5 py-2 last:border-0">
                <div className="min-w-0">
                  <p className="truncate text-[12.5px] text-ivory">{a.requester_name}</p>
                  <p className="truncate text-[10.5px] text-mist/40">{a.type} · {a.date} · {a.time}</p>
                </div>
                <span className="shrink-0 rounded-full border border-white/15 px-2 py-0.5 text-[10px] text-mist/60">{a.status}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </AppShell>
  );
}
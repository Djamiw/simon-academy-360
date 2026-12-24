import { useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Sparkles, Send, Loader2, Bot, Info } from "lucide-react";
import { SaCard, SaSectionTitle, SaSwitch } from "@/components/superadmin/SaCard";
import { askExecutive, getExecutiveBrief } from "@/lib/superAdmin";
import { demoAnswer } from "@/lib/platformDemoData";
import { fcfa } from "@/lib/format";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/super-admin/assistant")({
  loader: async () => getExecutiveBrief(),
  head: () => ({ meta: [{ title: "Assistant de direction — MentorIA Executive" }] }),
  component: AssistantPage,
});

const SUGGESTIONS = [
  "Combien d'académies sont actuellement actives ?",
  "Quel est mon chiffre d'affaires mensuel récurrent ?",
  "Quels clients arrivent à échéance ce mois-ci ?",
  "Quelle académie consomme le plus de ressources IA ?",
  "Quels clients ont des factures impayées ?",
  "Quelle est la rentabilité estimée de chaque abonnement ?",
  "Prépare mon rapport mensuel.",
  "Quels clients nécessitent un suivi commercial ?",
];

function AssistantPage() {
  const brief = Route.useLoaderData();
  const askFn = useServerFn(askExecutive);

  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "Bonjour. Je suis MentorIA Executive, votre assistant de direction. Je réponds uniquement à partir des indicateurs déterministes de la plateforme (académies, abonnements, quotas IA, coûts saisis). Je n'invente aucun chiffre et je n'effectue aucune action : je prépare vos décisions.",
    },
  ]);
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [demo, setDemo] = useState(false);
  const bottomRef = useRef(null);

  const send = async (text) => {
    const q = (text ?? question).trim();
    if (!q || loading) return;
    setQuestion("");
    setMessages((m) => [...m, { role: "user", content: q }]);
    setLoading(true);
    try {
      const answer = demo ? demoAnswer(q) : (await askFn({ data: { question: q } })).answer;
      setMessages((m) => [...m, { role: "assistant", content: answer || "Aucune réponse générée." }]);
    } catch (e) {
      setMessages((m) => [
        ...m,
        { role: "assistant", content: `Impossible d'obtenir une réponse : ${e?.message ?? "erreur inconnue"}` },
      ]);
    } finally {
      setLoading(false);
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-heading text-[24px] font-semibold tracking-tight">MentorIA Executive</h1>
          <p className="mt-1 text-[13px] text-[var(--sa-muted)]">
            Assistant de direction réservé au propriétaire de la plateforme. Les calculs proviennent de fonctions métier
            déterministes ; le modèle IA se contente de les interpréter.
          </p>
        </div>
        <div className="flex items-center gap-2.5 rounded-xl border border-[var(--sa-border)] bg-[var(--sa-surface)] px-3 py-2">
          <SaSwitch checked={demo} onChange={setDemo} />
          <div className="leading-tight">
            <p className="text-[11.5px] font-semibold">Mode démonstration</p>
            <p className="text-[10px] text-[var(--sa-muted)]">Sans appel IA payant</p>
          </div>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
        <SaCard className="flex min-h-[560px] flex-col !p-0">
          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {messages.map((m, i) => (
              <div key={i} className={cn("flex gap-3", m.role === "user" && "justify-end")}>
                {m.role === "assistant" && (
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#3B82F6] text-white">
                    <Bot className="h-4 w-4" />
                  </span>
                )}
                <div
                  className={cn(
                    "max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-[12.5px] leading-relaxed",
                    m.role === "user"
                      ? "bg-[var(--sa-primary)] text-white"
                      : "border border-[var(--sa-border)] bg-[var(--sa-surface-2)]"
                  )}
                >
                  {m.content}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex items-center gap-2 text-[12px] text-[var(--sa-muted)]">
                <Loader2 className="h-4 w-4 animate-spin" /> Analyse des indicateurs…
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <div className="border-t border-[var(--sa-border)] p-4">
            <div className="mb-3 flex flex-wrap gap-1.5">
              {SUGGESTIONS.slice(0, 4).map((s) => (
                <button
                  key={s}
                  onClick={() => send(s)}
                  disabled={loading}
                  className="rounded-full border border-[var(--sa-border)] px-2.5 py-1 text-[10.5px] text-[var(--sa-muted)] transition-colors hover:border-[var(--sa-border-strong)] hover:text-[var(--sa-text)]"
                >
                  {s}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <input
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && send()}
                placeholder="Posez une question sur votre entreprise…"
                className="sa-input"
              />
              <button onClick={() => send()} disabled={loading || !question.trim()} className="sa-btn sa-btn-primary shrink-0">
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                Envoyer
              </button>
            </div>
          </div>
        </SaCard>

        <div className="space-y-4">
          <SaCard>
            <SaSectionTitle title="Indicateurs transmis" subtitle="Calculés à l'instant par la plateforme" />
            <dl className="space-y-1.5 text-[12px]">
              <Line label="Académies" value={brief.counts.academies_total} />
              <Line label="Actives / essai / retard" value={`${brief.counts.active} / ${brief.counts.trial} / ${brief.counts.late}`} />
              <Line label="Étudiants" value={brief.counts.students_total} />
              <Line label="Formations" value={brief.counts.courses_total} />
              <Line label="MRR" value={fcfa(brief.finance.mrr)} />
              <Line label="ARR" value={fcfa(brief.finance.arr)} />
              <Line label="Impayés" value={fcfa(brief.finance.unpaid_amount)} />
              <Line label="Coûts (période)" value={brief.finance.has_costs ? fcfa(brief.finance.costs_range) : "Non renseigné"} />
              <Line label="Marge estimée" value={brief.finance.margin_month !== null ? fcfa(brief.finance.margin_month) : "Non disponible"} />
              <Line label="Requêtes IA" value={`${brief.counts.ai_requests} / ${brief.counts.ai_quota}`} />
            </dl>
          </SaCard>

          <SaCard>
            <p className="flex items-start gap-2 text-[11.5px] leading-relaxed text-[var(--sa-muted)]">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              L'assistant n'accède qu'aux indicateurs autorisés de l'entreprise SaaS. Il ne voit ni les journaux personnels
              des étudiants, ni les conversations privées, ni les documents confidentiels des académies. Il ne modifie
              jamais un abonnement, un quota ou une facture.
            </p>
          </SaCard>

          <SaCard>
            <p className="mb-2 text-[11.5px] font-semibold">Autres demandes types</p>
            <div className="flex flex-col gap-1.5">
              {SUGGESTIONS.slice(4).map((s) => (
                <button
                  key={s}
                  onClick={() => send(s)}
                  disabled={loading}
                  className="rounded-lg border border-[var(--sa-border)] px-3 py-2 text-left text-[11.5px] text-[var(--sa-muted)] transition-colors hover:text-[var(--sa-text)]"
                >
                  <Sparkles className="mr-1.5 inline h-3 w-3" /> {s}
                </button>
              ))}
            </div>
          </SaCard>
        </div>
      </div>
    </div>
  );
}

function Line({ label, value }) {
  return (
    <div className="flex justify-between gap-3 border-b border-[var(--sa-border)] py-1">
      <dt className="text-[var(--sa-muted)]">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  );
}
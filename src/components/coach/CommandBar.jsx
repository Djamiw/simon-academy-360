import { useState } from "react";
import { Send, Sparkles, Loader2 } from "lucide-react";
import { fcfa } from "@/lib/format";

const DEMO_ANSWERS = {
  gagné: "Ce mois-ci, vous avez encaissé 8 750 000 FCFA, soit une progression de 6 % par rapport à novembre. 650 000 FCFA restent en attente. Priorité : relancer les 4 factures échues avant vendredi.",
  rentable:
    "Votre formation la plus rentable est « Intelligence artificielle appliquée » avec 17 370 000 FCFA de revenus, suivie d'« Entreprendre au Burkina ». Priorité : ouvrir une seconde session de la formation IA en janvier.",
  étudiants:
    "27 étudiants sont identifiés comme ayant besoin d'accompagnement, dont 9 sans activité depuis 10 jours. Priorité : un message personnalisé aux 9 inactifs aujourd'hui.",
  conférence:
    "Pour votre prochaine conférence : 500 places, budget prévisionnel 3 200 000 FCFA, billetterie de 5 000 à 50 000 FCFA, communication sur 3 semaines. Priorité : valider la salle cette semaine.",
  rapport:
    "Rapport de la semaine : 48 nouvelles inscriptions, 8 750 000 FCFA encaissés, taux de complétion à 68 %. Priorité : transformer les 12 demandes de rendez-vous en rendez-vous confirmés.",
};

export default function CommandBar({ demo = false, onAsk, metrics, usage }) {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(false);
  const [quota, setQuota] = useState(usage ?? null);

  const suggestions = [
    "Combien ai-je gagné ce mois-ci ?",
    "Quelle est ma formation la plus rentable ?",
    "Quels étudiants ont besoin d'aide ?",
    "Organise ma prochaine conférence",
  ];

  const ask = async (q) => {
    const text = (q ?? question).trim();
    if (!text || loading) return;
    setLoading(true);
    setAnswer("");
    try {
      if (demo) {
        const key = Object.keys(DEMO_ANSWERS).find((k) => text.toLowerCase().includes(k));
        setAnswer(DEMO_ANSWERS[key] ?? DEMO_ANSWERS.rapport);
      } else {
        const res = await onAsk(text);
        if (res && typeof res === "object") {
          if (res.usage) setQuota(res.usage);
          setAnswer(res.quotaExceeded ? res.message : res.reply);
        } else {
          setAnswer(res);
        }
      }
    } catch {
      setAnswer("L'assistant est momentanément indisponible. Réessayez dans un instant.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-gold/25 bg-gradient-to-br from-gold/[0.10] via-forest-900/40 to-transparent p-5 sm:p-6">
      <p className="flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.22em] text-gold">
        <Sparkles className="h-3.5 w-3.5" /> Barre de commande intelligente
      </p>
      <div className="mt-4 flex items-center gap-2 rounded-xl border border-white/15 bg-forest-950/60 px-4 py-2.5">
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && ask()}
          placeholder="Posez votre question en langage naturel…"
          className="min-w-0 flex-1 bg-transparent text-[13.5px] text-ivory placeholder:text-mist/35 focus:outline-none"
        />
        <button
          onClick={() => ask()}
          disabled={loading || !question.trim()}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gold text-forest-950 transition-opacity disabled:opacity-40"
          aria-label="Envoyer"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        </button>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {suggestions.map((s) => (
          <button
            key={s}
            onClick={() => {
              setQuestion(s);
              ask(s);
            }}
            className="rounded-full border border-white/15 px-3 py-1.5 text-[11px] text-mist/60 transition-colors hover:border-gold/40 hover:text-gold"
          >
            {s}
          </button>
        ))}
      </div>
      {answer && (
        <div className="mt-4 rounded-xl border border-white/10 bg-forest-950/60 p-4">
          <p className="text-[13px] leading-relaxed text-mist/80">{answer}</p>
          {demo && (
            <p className="mt-2 text-[10.5px] uppercase tracking-[0.14em] text-gold/50">
              Réponse de démonstration
            </p>
          )}
        </div>
      )}
      {!demo && metrics && (
        <p className="mt-3 text-[10.5px] text-mist/30">
          L'assistant s'appuie sur vos données réelles : {metrics}
        </p>
      )}
      {!demo && quota && (
        <p className="mt-2 text-[10.5px] text-mist/35">
          Assistant de direction : {quota.used} / {quota.limit} demandes aujourd'hui
        </p>
      )}
    </div>
  );
}

export { fcfa };
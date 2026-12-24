import { useState } from "react";
import { Loader2, Sparkles, ArrowRight } from "lucide-react";

const ICONS = {
  direction: "Compass",
  secretaire: "CalendarClock",
  commercial: "TrendingUp",
  community: "Megaphone",
  pedagogie: "GraduationCap",
  finance: "PieChart",
  evenement: "Ticket",
  contenu: "Clapperboard",
  analyse: "Activity",
  bibliotheque: "Library",
};

export default function AgentGrid({ agents = [], onRun, demo = false, scopes = {} }) {
  const [active, setActive] = useState(null);
  const [request, setRequest] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const run = async () => {
    if (!request.trim() || loading) return;
    setLoading(true);
    setResult(null);
    try {
      const res = await onRun(active.key, request);
      if (res?.quotaExceeded) setResult({ error: res.message });
      else setResult(res);
    } catch {
      setResult({ error: "L'agent n'a pas pu produire le dossier. Réessayez." });
    } finally {
      setLoading(false);
    }
  };

  if (!agents.length) {
    return (
      <p className="rounded-2xl border border-dashed border-white/15 p-6 text-[13px] text-mist/50">
        Les collaborateurs IA apparaîtront ici dès que la configuration de l'académie sera chargée.
      </p>
    );
  }

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {agents.map((agent) => (
          <button
            key={agent.key}
            onClick={() => {
              setActive(agent);
              setRequest("");
              setResult(null);
            }}
            className="group relative overflow-hidden rounded-2xl border border-white/10 bg-forest-900/50 p-5 text-left transition-all hover:-translate-y-0.5 hover:border-gold/30 hover:bg-forest-800/60"
          >
            <div
              className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full opacity-0 blur-3xl transition-opacity group-hover:opacity-40"
              style={{ background: agent.accent || "#F1C67F" }}
            />
            <div className="flex items-start justify-between">
              <span
                className="flex h-10 w-10 items-center justify-center rounded-xl border text-[13px] font-bold"
                style={{ borderColor: `${agent.accent || "#F1C67F"}55`, color: agent.accent || "#F1C67F" }}
              >
                {agent.name?.slice(0, 1)}
              </span>
              <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[9.5px] font-semibold uppercase tracking-wider text-emerald-300/80">
                {agent.status}
              </span>
            </div>
            <p className="mt-4 font-display text-[15px] leading-snug text-ivory">{agent.name}</p>
            <p className="mt-2 text-[12px] leading-relaxed text-mist/55">{agent.mission}</p>
            <span className="mt-4 flex items-center gap-1.5 text-[11px] font-semibold text-gold/80">
              Confier une mission <ArrowRight className="h-3 w-3" />
            </span>
          </button>
        ))}
      </div>

      {active && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-forest-950/80 p-0 backdrop-blur-sm sm:items-center sm:p-6">
          <div className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl border border-white/15 bg-forest-900 p-6 sm:rounded-3xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-gold/70">
                  Collaborateur IA
                </p>
                <h3 className="mt-1.5 font-display text-xl text-ivory">{active.name}</h3>
                <p className="mt-1 text-[12.5px] text-mist/55">{active.mission}</p>
              </div>
              <button onClick={() => setActive(null)} className="text-[12px] text-mist/50 hover:text-ivory">
                Fermer
              </button>
            </div>

            {!demo && (scopes[active.key]?.length ?? 0) > 0 && (
              <div className="mt-4">
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-mist/40">
                  Données réelles consultées par cet agent
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {scopes[active.key].map((s) => (
                    <span
                      key={s}
                      className="rounded-full border border-gold/25 bg-gold/[0.06] px-2.5 py-1 text-[10.5px] text-gold/85"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <label className="mt-6 block text-[11px] font-semibold uppercase tracking-[0.16em] text-mist/45">
              Votre demande
            </label>
            <textarea
              value={request}
              onChange={(e) => setRequest(e.target.value)}
              rows={4}
              placeholder={
                demo
                  ? "Ex. : Organise une conférence sur l'entrepreneuriat à Ouagadougou pour 500 personnes dans trois semaines."
                  : "Décrivez la mission à confier à cet agent…"
              }
              className="mt-2 w-full resize-none rounded-xl border border-white/15 bg-forest-950/60 p-3.5 text-[13px] text-ivory placeholder:text-mist/30 focus:border-gold/50 focus:outline-none"
            />

            <button
              onClick={run}
              disabled={loading || !request.trim()}
              className="mt-3 inline-flex items-center gap-2 rounded-full bg-gold px-5 py-2.5 text-[12.5px] font-semibold text-forest-950 disabled:opacity-40"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              {loading ? "L'agent travaille…" : "Préparer le dossier"}
            </button>

            {result && (
              <div className="mt-5 rounded-xl border border-white/10 bg-forest-950/60 p-4">
                {result.error ? (
                  <p className="text-[13px] text-red-300">{result.error}</p>
                ) : (
                  <>
                    <pre className="whitespace-pre-wrap font-body text-[12.5px] leading-relaxed text-mist/80">
                      {result.deliverable}
                    </pre>
                    {result.data_used?.length > 0 && (
                      <p className="mt-3 text-[10.5px] text-mist/45">
                        Données mobilisées : {result.data_used.join(" · ")}
                      </p>
                    )}
                    <p className="mt-4 border-t border-white/10 pt-3 text-[10.5px] uppercase tracking-[0.14em] text-gold/60">
                      Dossier soumis à validation humaine — aucune action externe déclenchée
                      {demo ? " · Aperçu de démonstration" : ""}
                    </p>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

export { ICONS };
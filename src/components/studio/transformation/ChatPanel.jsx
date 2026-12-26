import { useState } from "react";
import { toast } from "sonner";
import { Check, Loader2, MessageSquare, Send, X } from "lucide-react";

const EXAMPLES = [
  "Adapte cette formation à des jeunes entrepreneurs de Ouagadougou.",
  "Réduis la durée à trois heures.",
  "Ajoute un jeu de rôle dans le deuxième module.",
  "Rends cette leçon accessible à un débutant.",
];

export default function ChatPanel({
  record,
  busy,
  pendingProposal,
  onSend,
  onApply,
  onDiscard,
}) {
  const [message, setMessage] = useState("");
  const chat = record.chat ?? [];
  const drafted = Boolean(record.draft_course_id);
  const ready = Boolean(record.analysis || record.proposal);
  const sending = busy === "chat";

  const send = async (text) => {
    const value = String(text ?? message).trim();
    if (value.length < 4) {
      toast.error("Écrivez au moins quelques mots.");
      return;
    }
    setMessage("");
    await onSend(value);
  };

  return (
    <div className="rounded-2xl border border-white/10 bg-forest-900/50 p-5">
      <p className="flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-gold/70">
        <MessageSquare className="h-3.5 w-3.5" /> Atelier — Ingénieur pédagogique IA
      </p>
      <p className="mt-1.5 text-[12px] leading-relaxed text-mist/50">
        Donnez des instructions pour ajuster le programme : public, durée, ton, exercices, exemples
        locaux… Vous choisissez ensuite d'appliquer ou non les modifications proposées.
      </p>

      {drafted && (
        <p className="mt-3 rounded-xl border border-emerald-400/25 bg-emerald-400/[0.06] p-3 text-[11.5px] text-emerald-200/85">
          Un brouillon a déjà été créé depuis cette transformation : poursuivez les modifications
          dans l'éditeur de la formation.
        </p>
      )}

      <div className="mt-4 max-h-[380px] space-y-2.5 overflow-y-auto pr-1">
        {chat.length === 0 ? (
          <p className="rounded-xl border border-dashed border-white/10 p-4 text-center text-[11.5px] text-mist/40">
            Aucun échange pour l'instant.
          </p>
        ) : (
          chat.map((m, i) => (
            <div
              key={`${m.at}-${i}`}
              className={
                m.role === "coach"
                  ? "ml-8 rounded-2xl rounded-br-md border border-gold/25 bg-gold/[0.07] p-3 text-[12px] leading-relaxed text-ivory"
                  : "mr-8 rounded-2xl rounded-bl-md border border-white/10 bg-forest-950/60 p-3 text-[12px] leading-relaxed text-mist/75"
              }
            >
              <p className="mb-1 text-[9.5px] font-semibold uppercase tracking-[0.16em] text-mist/35">
                {m.role === "coach" ? "Vous" : "Ingénieur pédagogique IA"}
              </p>
              <p className="whitespace-pre-wrap">{m.text}</p>
            </div>
          ))
        )}
        {sending && (
          <div className="mr-8 flex items-center gap-2 rounded-2xl border border-white/10 bg-forest-950/60 p-3 text-[12px] text-mist/55">
            <Loader2 className="h-3.5 w-3.5 animate-spin" /> L'ingénieur IA réfléchit…
          </div>
        )}
      </div>

      {pendingProposal && !drafted && (
        <div className="mt-3 rounded-xl border border-gold/40 bg-gold/[0.08] p-3.5">
          <p className="text-[12px] font-semibold text-gold">
            L'ingénieur IA propose une version modifiée du programme.
          </p>
          <p className="mt-1 text-[11px] leading-relaxed text-mist/55">
            Rien n'est appliqué sans votre accord. La version actuelle sera conservée dans
            l'historique.
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            <button
              onClick={onApply}
              disabled={busy === "save"}
              className="inline-flex items-center gap-1.5 rounded-full bg-gold px-3.5 py-1.5 text-[11.5px] font-semibold text-forest-950 disabled:opacity-50"
            >
              {busy === "save" ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />}
              Appliquer au programme
            </button>
            <button
              onClick={onDiscard}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3.5 py-1.5 text-[11.5px] text-ivory"
            >
              <X className="h-3 w-3" /> Ignorer
            </button>
          </div>
        </div>
      )}

      {!drafted && (
        <>
          <div className="mt-4 flex flex-wrap gap-1.5">
            {EXAMPLES.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => setMessage(ex)}
                disabled={!ready || sending}
                className="rounded-full border border-white/10 px-2.5 py-1 text-[10.5px] text-mist/50 hover:border-gold/30 hover:text-gold disabled:opacity-40"
              >
                {ex}
              </button>
            ))}
          </div>
          <div className="mt-2.5 flex items-end gap-2">
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={2}
              placeholder={ready ? "Votre instruction à l'ingénieur pédagogique…" : "Lancez d'abord l'analyse du document."}
              disabled={!ready || sending}
              className="flex-1 resize-y rounded-xl border border-white/10 bg-forest-900/70 px-3.5 py-2.5 text-[12.5px] leading-relaxed text-ivory placeholder:text-mist/30 outline-none focus:border-gold/50 disabled:opacity-50"
            />
            <button
              onClick={() => send()}
              disabled={!ready || sending || message.trim().length < 4}
              className="inline-flex items-center gap-1.5 rounded-full bg-gold px-4 py-2.5 text-[12px] font-semibold text-forest-950 disabled:opacity-40"
            >
              {sending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
              Envoyer
            </button>
          </div>
          <p className="mt-2 text-[10.5px] text-mist/40">1 appel IA par message.</p>
        </>
      )}
    </div>
  );
}
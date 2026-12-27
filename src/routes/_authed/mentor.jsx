import { useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Send, Sparkles, Loader2, Plus } from "lucide-react";
import {
  mentorChat,
  getStudentSpace,
  getMentorConversation,
  saveMentorConversation,
} from "@/lib/studentSpace";
import MentorSources from "@/components/student/MentorSources";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/mentor")({
  validateSearch: (search) => ({
    lesson: typeof search.lesson === "string" && search.lesson ? search.lesson : undefined,
    course: typeof search.course === "string" && search.course ? search.course : undefined,
  }),
  loader: async () => getStudentSpace(),
  component: MentorPage,
  head: () => ({ meta: [{ title: "Mon mentor IA — Simon Academy 360°" }] }),
});

const SUGGESTIONS = [
  "Je ne sais pas par où commencer",
  "Explique-moi ce chapitre",
  "Prépare-moi un programme de 30 jours",
  "Aide-moi à atteindre mes objectifs",
  "Évalue mes connaissances",
  "Donne-moi un exercice pratique",
  "Fais-moi réviser",
  "Aide-moi à rester motivé",
];

function MentorPage() {
  const { profile, current, mentorUsage, assistantName } = Route.useLoaderData();
  const search = Route.useSearch();
  const ask = useServerFn(mentorChat);
  const loadConversation = useServerFn(getMentorConversation);
  const persistConversation = useServerFn(saveMentorConversation);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [convId, setConvId] = useState(null);
  const [usage, setUsage] = useState(mentorUsage ?? null);
  const bottom = useRef(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const conv = await loadConversation();
        if (active && conv?.id) {
          setConvId(conv.id);
          setMessages(conv.messages ?? []);
        }
      } catch {
        /* première conversation */
      }
    })();
    return () => {
      active = false;
    };
  }, [loadConversation]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const persist = async (next) => {
    try {
      const saved = await persistConversation({
        data: {
          id: convId,
          messages: next.map((m) => ({
            role: m.role,
            content: m.content,
            ...(m.sources?.length ? { sources: m.sources } : {}),
            ...(m.suggestion ? { suggestion: m.suggestion } : {}),
          })),
        },
      });
      if (saved?.id) setConvId(saved.id);
    } catch {
      /* l'historique local reste utilisable */
    }
  };

  const send = async (text) => {
    const content = (text ?? input).trim();
    if (!content || loading) return;
    const next = [...messages, { role: "user", content }];
    setMessages(next);
    setInput("");
    setLoading(true);
    try {
      const res = await ask({
        data: {
          message: content,
          history: messages.slice(-8).map((m) => ({ role: m.role, content: m.content })),
          ...(search.lesson || search.course
            ? { context: { lessonId: search.lesson, courseId: search.course } }
            : {}),
        },
      });
      if (res?.usage) setUsage(res.usage);
      if (res?.quotaExceeded) {
        setMessages([...next, { role: "assistant", content: res.message }]);
        return;
      }
      const withReply = [
        ...next,
        {
          role: "assistant",
          content: res.reply || "Je n'ai pas de réponse pour le moment.",
          sources: res.sources ?? [],
          suggestion: res.suggestion ?? null,
        },
      ];
      setMessages(withReply);
      persist(withReply);
    } catch {
      setMessages([...next, { role: "assistant", content: "Je rencontre un problème technique. Réessayez dans un instant." }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex h-[calc(100svh-64px)] max-w-[900px] flex-col px-4 pt-6 sm:px-8 lg:h-[calc(100svh-0px)]">
      <div className="flex items-center justify-between">
        <div>
          <p className="flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.24em] text-gold/70">
            <Sparkles className="h-3.5 w-3.5" /> {assistantName || "Mon mentor IA"}
          </p>
          <h1 className="mt-1.5 font-display text-2xl text-ivory">
            Bonjour {profile?.full_name?.split(" ")[0] ?? ""},
          </h1>
          <p className="mt-1 text-[12px] text-mist/50">
            {profile?.learning_path_title ? `Parcours : ${profile.learning_path_title}` : "Votre mentor personnel"}
            {current ? ` · ${current.course_title}` : ""}
          </p>
          {usage && (
            <p className="mt-1 text-[10.5px] text-mist/35">
              {usage.used} / {usage.limit} messages aujourd'hui
            </p>
          )}
        </div>
        <button
          onClick={() => {
            setMessages([]);
            setConvId(null);
          }}
          className="flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 text-[11px] text-mist/60 hover:text-ivory"
        >
          <Plus className="h-3.5 w-3.5" /> Nouveau
        </button>
      </div>

      <div className="mt-5 flex-1 space-y-4 overflow-y-auto rounded-2xl border border-white/10 bg-forest-900/40 p-4 sm:p-5">
        {messages.length === 0 && (
          <div className="rounded-2xl border border-gold/20 bg-gold/[0.05] p-4">
            <p className="text-[13px] leading-relaxed text-mist/75">
              Je connais votre objectif ({profile?.main_goal ?? "à définir"}), votre niveau et vos
              formations en cours. Je réponds à partir des leçons et ressources auxquelles vous avez
              accès, et j'affiche les sources utilisées. Posez-moi une question, ou choisissez une
              suggestion ci-dessous.
            </p>
          </div>
        )}
        {messages.map((m, i) => (
          <div
            key={i}
            className={cn(
              "max-w-[86%] rounded-2xl px-4 py-3 text-[13px] leading-relaxed",
              m.role === "user"
                ? "ml-auto rounded-br-sm bg-gold/15 text-ivory"
                : "rounded-bl-sm bg-forest-950/70 text-mist/80"
            )}
          >
            <p className="whitespace-pre-wrap">{m.content}</p>
            {m.role === "assistant" && (
              <MentorSources sources={m.sources} suggestion={m.suggestion} />
            )}
          </div>
        ))}
        {loading && (
          <div className="flex items-center gap-2 text-[12px] text-mist/40">
            <Loader2 className="h-3.5 w-3.5 animate-spin" /> Votre mentor réfléchit…
          </div>
        )}
        <div ref={bottom} />
      </div>

      <div className="mt-3 flex gap-2 overflow-x-auto pb-2 no-scrollbar">
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            onClick={() => send(s)}
            className="shrink-0 rounded-full border border-white/15 px-3 py-1.5 text-[11px] text-mist/60 transition-colors hover:border-gold/40 hover:text-gold"
          >
            {s}
          </button>
        ))}
      </div>

      <div className="mb-4 flex items-center gap-2 rounded-2xl border border-white/15 bg-forest-950/70 px-4 py-2.5">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && send()}
          placeholder="Écrivez votre message…"
          className="min-w-0 flex-1 bg-transparent text-[13.5px] text-ivory placeholder:text-mist/30 focus:outline-none"
        />
        <button
          onClick={() => send()}
          disabled={loading || !input.trim()}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gold text-forest-950 disabled:opacity-40"
          aria-label="Envoyer"
        >
          <Send className="h-4 w-4" />
        </button>
      </div>
      <p className="mb-3 text-center text-[10px] text-mist/25">
        Le mentor IA ne parle jamais au nom du Coach Simon et ne remplace pas un accompagnement humain.
      </p>
    </div>
  );
}
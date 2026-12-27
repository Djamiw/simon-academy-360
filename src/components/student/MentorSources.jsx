import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { BookOpen, ExternalLink, FileText, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { openMentorSource } from "@/lib/studentSpace";

// Sources citées par le mentor : liens vers la leçon (lecteur, leçon ouverte)
// ou vers la ressource étudiante (lien signé redemandé au serveur au clic).
export default function MentorSources({ sources = [], suggestion = null }) {
  const openResource = useServerFn(openMentorSource);
  const [busyId, setBusyId] = useState("");

  const handleResource = async (source) => {
    setBusyId(source.id);
    try {
      const res = await openResource({ data: { id: source.id } });
      if (res?.url) window.open(res.url, "_blank", "noopener,noreferrer");
      else toast.error("Ressource indisponible");
    } catch (e) {
      toast.error(e?.message ?? "Accès refusé à cette ressource");
    } finally {
      setBusyId("");
    }
  };

  if (!sources.length && !suggestion) return null;

  const chipCls =
    "inline-flex items-center gap-1.5 rounded-full border border-gold/30 bg-gold/[0.06] px-2.5 py-1 text-[10.5px] text-gold transition-colors hover:bg-gold/15";

  return (
    <div className="mt-3 border-t border-white/10 pt-2.5">
      {sources.length > 0 && (
        <>
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.18em] text-gold/60">
            Sources utilisées
          </p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {sources.map((s) => {
              const key = `${s.type}:${s.id}`;
              const label = (
                <>
                  {s.type === "lesson" ? (
                    <BookOpen className="h-3 w-3 shrink-0" />
                  ) : (
                    <FileText className="h-3 w-3 shrink-0" />
                  )}
                  <span className="max-w-[280px] truncate">
                    {s.type === "lesson" && s.courseTitle ? `${s.courseTitle} · ` : ""}
                    {s.title || (s.type === "lesson" ? "Leçon" : "Ressource")}
                    {s.timestamp ? ` · ${s.timestamp}` : ""}
                  </span>
                  {s.type === "resource" && busyId === s.id ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <ExternalLink className="h-3 w-3 shrink-0 opacity-60" />
                  )}
                </>
              );
              return s.type === "lesson" && s.courseId ? (
                <Link
                  key={key}
                  to="/apprentissage/$courseId"
                  params={{ courseId: s.courseId }}
                  search={{ lesson: s.id }}
                  className={chipCls}
                >
                  {label}
                </Link>
              ) : (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleResource(s)}
                  disabled={busyId === s.id}
                  className={chipCls}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </>
      )}
      {suggestion?.courseId && (
        <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-mist/55">
          <span>Leçon à consulter :</span>
          <Link
            to="/apprentissage/$courseId"
            params={{ courseId: suggestion.courseId }}
            search={{ lesson: suggestion.id }}
            className="inline-flex items-center gap-1 rounded-full border border-white/15 px-2.5 py-1 text-[10.5px] text-ivory transition-colors hover:border-gold/40 hover:text-gold"
          >
            <BookOpen className="h-3 w-3" />
            {suggestion.courseTitle ? `${suggestion.courseTitle} · ` : ""}
            {suggestion.title}
          </Link>
        </div>
      )}
    </div>
  );
}
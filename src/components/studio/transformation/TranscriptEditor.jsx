import { useEffect, useState } from "react";
import { AlertTriangle, Clock, Loader2, Save } from "lucide-react";
import { formatTimecode, normalizeCues, transcriptWarnings } from "@/lib/transformationShared";

// Transcription éditable : repères temporels cliquables, passages à vérifier, correction manuelle.
export default function TranscriptEditor({ cues = [], text = "", onSave, onSeek, saving, disabled }) {
  const hasCues = Array.isArray(cues) && cues.length > 0;
  const [draftCues, setDraftCues] = useState(cues);
  const [draftText, setDraftText] = useState(text);

  useEffect(() => setDraftCues(cues), [cues]);
  useEffect(() => setDraftText(text), [text]);

  const warnings = hasCues ? transcriptWarnings(draftCues) : [];
  const dirty = hasCues
    ? JSON.stringify(draftCues) !== JSON.stringify(cues)
    : draftText.trim() !== String(text ?? "").trim();

  const setCue = (i, value) =>
    setDraftCues((prev) => prev.map((c, j) => (j === i ? { ...c, text: value } : c)));

  return (
    <div className="mt-2">
      {hasCues ? (
        <div className="max-h-[360px] space-y-1.5 overflow-auto rounded-xl border border-white/10 bg-forest-950/50 p-2">
          {draftCues.map((cue, i) => {
            const cueWarnings = warnings.filter((w) => w.index === i);
            return (
              <div key={i} className="rounded-lg border border-white/5 bg-forest-900/50 p-1.5">
                <div className="flex items-start gap-2">
                  {cue.start != null ? (
                    <button
                      type="button"
                      onClick={() => onSeek?.(cue.start)}
                      title="Écouter ce passage"
                      className="mt-0.5 inline-flex shrink-0 items-center gap-1 rounded-md border border-gold/30 px-1.5 py-0.5 text-[10px] font-medium text-gold hover:bg-gold/10"
                    >
                      <Clock className="h-2.5 w-2.5" /> {formatTimecode(cue.start)}
                    </button>
                  ) : (
                    <span className="mt-0.5 shrink-0 rounded-md border border-white/10 px-1.5 py-0.5 text-[10px] text-mist/40">
                      sans repère
                    </span>
                  )}
                  <textarea
                    value={cue.text}
                    onChange={(e) => setCue(i, e.target.value)}
                    rows={Math.max(1, Math.ceil((cue.text?.length || 0) / 70))}
                    disabled={disabled}
                    className="w-full resize-y rounded-md border border-transparent bg-transparent px-1 py-0.5 text-[11.5px] leading-relaxed text-mist/85 outline-none focus:border-gold/40 focus:bg-forest-950/60"
                  />
                </div>
                {cueWarnings.map((w, wi) => (
                  <p key={wi} className="mt-1 flex items-center gap-1 pl-1 text-[10px] text-amber-200/85">
                    <AlertTriangle className="h-3 w-3 shrink-0" /> {w.label}
                  </p>
                ))}
              </div>
            );
          })}
        </div>
      ) : (
        <textarea
          value={draftText}
          onChange={(e) => setDraftText(e.target.value)}
          rows={12}
          disabled={disabled}
          className="w-full resize-y rounded-xl border border-white/10 bg-forest-950/60 p-3 text-[11.5px] leading-relaxed text-mist/85 outline-none focus:border-gold/50"
        />
      )}
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() =>
            onSave?.(hasCues ? { cues: normalizeCues(draftCues) } : { text: draftText })
          }
          disabled={!dirty || saving || disabled}
          className="inline-flex items-center gap-1.5 rounded-full bg-gold px-3.5 py-1.5 text-[11.5px] font-semibold text-forest-950 disabled:opacity-40"
        >
          {saving ? <Loader2 className="h-3 w-3 animate-spin" /> : <Save className="h-3 w-3" />}
          Enregistrer la transcription
        </button>
        <span className="text-[10.5px] text-mist/40">
          {hasCues
            ? `${draftCues.length} repère(s) temporel(s) conservé(s)`
            : `${draftText.trim().length.toLocaleString("fr-FR")} caractère(s)`}
          {dirty ? " · modifications non enregistrées" : ""}
        </span>
      </div>
    </div>
  );
}
import { History } from "lucide-react";
import { shortDate } from "@/lib/format";

export default function VersionsPanel({ versions = [], onRestore, busy }) {
  if (!versions.length) return null;
  return (
    <div className="rounded-2xl border border-white/10 bg-forest-900/40 p-4">
      <p className="flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-gold/70">
        <History className="h-3.5 w-3.5" /> Historique des versions
      </p>
      <ul className="mt-2 space-y-1.5">
        {[...versions].reverse().map((v) => (
          <li
            key={v.id}
            className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-mist/60"
          >
            <span>
              {v.label} · {shortDate(v.at)}
            </span>
            <button
              onClick={() => {
                if (
                  window.confirm(
                    "Restaurer cette version ? La version actuelle sera conservée dans l'historique."
                  )
                )
                  onRestore(v.id);
              }}
              disabled={busy}
              className="rounded-full border border-white/15 px-2.5 py-1 text-[10.5px] text-ivory hover:border-gold/40 disabled:opacity-40"
            >
              Restaurer
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
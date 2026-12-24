import { RANGE_OPTIONS } from "@/lib/saRange";
import { cn } from "@/lib/utils";

// Filtre de période : aujourd'hui, 7 j, 30 j, 3 mois, 12 mois, personnalisé.
export default function RangeFilter({ value, onChange, custom, onCustomChange }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex flex-wrap gap-1 rounded-xl border border-[var(--sa-border)] bg-[var(--sa-surface)] p-1">
        {RANGE_OPTIONS.map((opt) => (
          <button
            key={opt.key}
            onClick={() => onChange(opt.key)}
            className={cn(
              "rounded-lg px-2.5 py-1.5 text-[11.5px] font-medium transition-colors",
              value === opt.key
                ? "bg-[var(--sa-primary)] text-white"
                : "text-[var(--sa-muted)] hover:text-[var(--sa-text)]"
            )}
          >
            {opt.label}
          </button>
        ))}
      </div>
      {value === "custom" && (
        <div className="flex items-center gap-2">
          <input
            type="date"
            value={custom?.from ?? ""}
            onChange={(e) => onCustomChange({ ...custom, from: e.target.value })}
            className="sa-input !w-auto"
          />
          <span className="text-[11px] text-[var(--sa-muted)]">au</span>
          <input
            type="date"
            value={custom?.to ?? ""}
            onChange={(e) => onCustomChange({ ...custom, to: e.target.value })}
            className="sa-input !w-auto"
          />
        </div>
      )}
    </div>
  );
}
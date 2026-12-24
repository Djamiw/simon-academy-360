import { cn } from "@/lib/utils";

export function SaCard({ className, children, ...rest }) {
  return (
    <div className={cn("sa-card p-5", className)} {...rest}>
      {children}
    </div>
  );
}

export function SaSectionTitle({ title, subtitle, action }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="font-heading text-[19px] font-semibold tracking-tight">{title}</h2>
        {subtitle && <p className="mt-1 text-[12.5px] text-[var(--sa-muted)]">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

const STATUS_STYLES = {
  brouillon: "bg-slate-500/15 text-slate-400 border-slate-500/25",
  configuration: "bg-blue-500/15 text-blue-400 border-blue-500/25",
  essai: "bg-amber-500/15 text-amber-400 border-amber-500/25",
  active: "bg-emerald-500/15 text-emerald-400 border-emerald-500/25",
  demo: "bg-violet-500/15 text-violet-400 border-violet-500/25",
  retard: "bg-red-500/15 text-red-400 border-red-500/25",
  suspendue: "bg-amber-500/15 text-amber-400 border-amber-500/25",
  archivée: "bg-slate-500/15 text-slate-400 border-slate-500/25",
};

const STATUS_LABELS = {
  brouillon: "Brouillon",
  configuration: "En configuration",
  essai: "Période d'essai",
  active: "Active",
  demo: "Démonstration",
  retard: "Paiement en retard",
  suspendue: "Suspendue",
  archivée: "Archivée",
};

export function StatusBadge({ status }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10.5px] font-semibold",
        STATUS_STYLES[status] ?? "bg-slate-500/15 text-slate-400 border-slate-500/25"
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {STATUS_LABELS[status] ?? status ?? "—"}
    </span>
  );
}

export function SaEmpty({ title, hint }) {
  return (
    <div className="sa-card flex flex-col items-center justify-center gap-1.5 px-6 py-14 text-center">
      <p className="text-[13.5px] font-semibold">{title}</p>
      {hint && <p className="max-w-sm text-[12px] text-[var(--sa-muted)]">{hint}</p>}
    </div>
  );
}

export function SaSwitch({ checked, onChange, disabled = false }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative h-5 w-9 shrink-0 rounded-full transition-colors",
        checked ? "bg-[var(--sa-primary)]" : "bg-[var(--sa-border-strong)]",
        disabled && "cursor-not-allowed opacity-40"
      )}
    >
      <span
        className={cn(
          "absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all",
          checked ? "left-[18px]" : "left-0.5"
        )}
      />
    </button>
  );
}
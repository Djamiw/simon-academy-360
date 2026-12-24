import { cn } from "@/lib/utils";

export default function KpiCard({ icon: Icon, label, value, hint, tone = "default" }) {
  const tones = {
    default: "text-[var(--sa-primary-soft)] bg-[var(--sa-primary)]/12",
    blue: "text-[#60A5FA] bg-[#3B82F6]/12",
    success: "text-[#34D399] bg-[#10B981]/12",
    warn: "text-[#FBBF24] bg-[#F59E0B]/12",
    danger: "text-[#F87171] bg-[#EF4444]/12",
  };
  return (
    <div className="sa-card group relative overflow-hidden p-4 transition-colors hover:border-[var(--sa-border-strong)]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[var(--sa-muted)]">{label}</p>
          <p className="mt-1.5 font-data text-[22px] font-semibold leading-none tracking-tight">{value}</p>
          {hint && <p className="mt-1.5 text-[11px] text-[var(--sa-muted)]">{hint}</p>}
        </div>
        {Icon && (
          <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-xl", tones[tone])}>
            <Icon className="h-4 w-4" strokeWidth={1.8} />
          </span>
        )}
      </div>
    </div>
  );
}
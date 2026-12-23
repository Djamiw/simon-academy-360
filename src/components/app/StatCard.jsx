import { cn } from "@/lib/utils";

export default function StatCard({ label, value, hint, icon: Icon, tone = "default" }) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-white/10 bg-forest-900/60 p-5 transition-colors hover:border-white/20",
        tone === "gold" && "border-gold/25 bg-gold/[0.06]"
      )}
    >
      <div className="flex items-start justify-between">
        <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-mist/50">{label}</p>
        {Icon && <Icon className={cn("h-4 w-4", tone === "gold" ? "text-gold" : "text-mist/35")} strokeWidth={1.7} />}
      </div>
      <p className={cn("mt-3 font-data text-[22px] font-semibold leading-none", tone === "gold" ? "text-gold" : "text-ivory")}>
        {value}
      </p>
      {hint && <p className="mt-2 text-[11.5px] text-mist/40">{hint}</p>}
    </div>
  );
}
import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronLeft, LogOut, Sparkles, Home as HomeIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { initials } from "@/lib/format";

export default function AppShell({ nav = [], user = {}, demo = false, children, accentLabel, brand }) {
  const [collapsed, setCollapsed] = useState(false);
  const brandName = brand?.name || "Simon Academy";
  const brandAccent = brand ? brand.accent ?? "" : "360°";

  return (
    <div className="min-h-screen bg-forest-950">
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-white/10 bg-forest-900/95 backdrop-blur transition-all duration-300 lg:flex",
          collapsed ? "w-[78px]" : "w-[252px]"
        )}
      >
        <div className="flex h-[74px] items-center justify-between px-5">
          {!collapsed && (
            <Link to="/" className="font-display text-[15px] leading-none text-ivory">
              {brandName} {brandAccent && <span className="italic text-gold">{brandAccent}</span>}
            </Link>
          )}
          <button
            onClick={() => setCollapsed((v) => !v)}
            className="rounded-full p-1.5 text-mist/50 transition-colors hover:text-gold"
            aria-label="Réduire le menu"
          >
            <ChevronLeft className={cn("h-4 w-4 transition-transform", collapsed && "rotate-180")} />
          </button>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4 no-scrollbar">
          {nav.map((item) => {
            const Icon = item.icon;
            const className = cn(
              "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium text-mist/60 transition-colors hover:bg-white/5 hover:text-ivory",
              collapsed && "justify-center px-0"
            );
            const content = (
              <>
                <Icon className="h-[17px] w-[17px] shrink-0" strokeWidth={1.7} />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </>
            );
            if (item.anchor) {
              return (
                <button key={item.label} onClick={() => item.onClick?.()} className={cn(className, "w-full text-left")}>
                  {content}
                </button>
              );
            }
            return (
              <Link
                key={item.label}
                to={item.to}
                params={item.params}
                className={className}
                activeProps={{ className: "bg-white/[0.07] text-gold" }}
                activeOptions={{ exact: item.exact }}
              >
                {content}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-3">
          {demo && !collapsed && (
            <div className="mb-3 rounded-xl border border-gold/25 bg-gold/[0.07] p-3">
              <p className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-gold">
                <Sparkles className="h-3 w-3" /> Mode démonstration
              </p>
              <p className="mt-1.5 text-[11px] leading-relaxed text-mist/55">
                Données fictives. Aucune action réelle n'est déclenchée.
              </p>
            </div>
          )}
          <div className={cn("flex items-center gap-3", collapsed && "justify-center")}>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gold/15 text-[11px] font-bold text-gold">
              {initials(user.name || "SA")}
            </span>
            {!collapsed && (
              <div className="min-w-0">
                <p className="truncate text-[12.5px] font-semibold text-ivory">{user.name}</p>
                <p className="truncate text-[10.5px] text-mist/45">{user.role}</p>
              </div>
            )}
          </div>
          {!collapsed && (
            <Link
              to="/"
              className="mt-3 flex items-center gap-2 rounded-lg px-2 py-1.5 text-[11.5px] text-mist/45 transition-colors hover:text-ivory"
            >
              <LogOut className="h-3.5 w-3.5" /> Quitter l'espace
            </Link>
          )}
          {collapsed && (
            <Link
              to="/"
              className="mt-3 flex justify-center rounded-lg py-1.5 text-mist/45 transition-colors hover:text-ivory"
              aria-label="Accueil du site"
              title="Accueil du site"
            >
              <HomeIcon className="h-4 w-4" />
            </Link>
          )}
        </div>
      </aside>

      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-white/10 bg-forest-950/90 px-4 backdrop-blur lg:hidden">
        <Link to="/" className="font-display text-[15px] text-ivory">
          {brandName} {brandAccent && <span className="italic text-gold">{brandAccent}</span>}
        </Link>
        <div className="flex items-center gap-2">
          {accentLabel && (
            <span className="rounded-full bg-gold/15 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-gold">
              {accentLabel}
            </span>
          )}
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gold/15 text-[10px] font-bold text-gold">
            {initials(user.name || "SA")}
          </span>
        </div>
      </header>

      <main className={cn("min-h-screen pb-24 transition-all duration-300 lg:pb-10", collapsed ? "lg:pl-[78px]" : "lg:pl-[252px]")}>
        {children}
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-forest-950/95 backdrop-blur lg:hidden">
        <div className="flex items-stretch justify-around">
          {nav.slice(0, 5).map((item) => {
            const Icon = item.icon;
            const cls = "flex flex-1 flex-col items-center gap-1 py-2.5 text-[9.5px] font-medium text-mist/50";
            if (item.anchor) {
              return (
                <button key={item.label} onClick={() => item.onClick?.()} className={cls}>
                  <Icon className="h-[18px] w-[18px]" strokeWidth={1.7} />
                  {item.short || item.label}
                </button>
              );
            }
            return (
              <Link
                key={item.label}
                to={item.to}
                params={item.params}
                className={cls}
                activeProps={{ className: "text-gold" }}
                activeOptions={{ exact: item.exact }}
              >
                <Icon className="h-[18px] w-[18px]" strokeWidth={1.7} />
                {item.short || item.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
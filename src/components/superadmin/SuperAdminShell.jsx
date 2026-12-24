import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, Sun, Moon, LogOut, Menu, X, ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";
import { initials } from "@/lib/format";
import { SA_NAV } from "@/components/superadmin/nav";

export default function SuperAdminShell({ companyName = "MentorIA", user = {}, children }) {
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [theme, setTheme] = useState("dark");

  useEffect(() => {
    const saved = window.localStorage.getItem("mentoria-theme");
    if (saved === "light" || saved === "dark") setTheme(saved);
  }, []);

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    window.localStorage.setItem("mentoria-theme", next);
  };

  const navContent = (compact) => (
    <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4 no-scrollbar">
      {SA_NAV.map((group) => (
        <div key={group.section}>
          {!compact && (
            <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--sa-muted)]">
              {group.section}
            </p>
          )}
          <div className="space-y-0.5">
            {group.items.map((item) => {
              const Icon = item.icon;
              if (item.disabled) {
                return (
                  <div
                    key={item.label}
                    title={item.note ? `${item.label} — ${item.note}` : `${item.label} — phase ultérieure`}
                    className={cn(
                      "flex items-center gap-3 rounded-xl px-3 py-2 text-[12.5px] text-[var(--sa-muted)] opacity-45",
                      compact && "justify-center px-0"
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" strokeWidth={1.7} />
                    {!compact && (
                      <span className="flex-1 truncate">
                        {item.label}
                        <span className="ml-1.5 rounded bg-[var(--sa-surface-2)] px-1.5 py-0.5 text-[9px] uppercase tracking-wider">
                          à venir
                        </span>
                      </span>
                    )}
                  </div>
                );
              }
              return (
                <Link
                  key={item.label}
                  to={item.to}
                  preload={false}
                  onClick={() => setDrawer(false)}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-3 py-2 text-[12.5px] font-medium text-[var(--sa-muted)] transition-colors hover:bg-[var(--sa-surface-2)] hover:text-[var(--sa-text)]",
                    compact && "justify-center px-0"
                  )}
                  activeProps={{ className: "bg-[var(--sa-surface-2)] text-[var(--sa-text)] shadow-[inset_2px_0_0_var(--sa-primary)]" }}
                  activeOptions={{ exact: item.exact }}
                >
                  <Icon className="h-4 w-4 shrink-0" strokeWidth={1.7} />
                  {!compact && <span className="truncate">{item.label}</span>}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );

  const brand = (
    <div className="flex items-center gap-2.5">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#3B82F6] text-[13px] font-bold text-white">
        M
      </span>
      <div className="min-w-0 leading-tight">
        <p className="truncate font-heading text-[14px] font-semibold tracking-tight">{companyName}</p>
        <p className="text-[9.5px] uppercase tracking-[0.16em] text-[var(--sa-muted)]">Super administration</p>
      </div>
    </div>
  );

  return (
    <div className="sa-root min-h-screen" data-theme={theme}>
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-[var(--sa-border)] bg-[var(--sa-surface)] transition-all duration-300 lg:flex",
          collapsed ? "w-[76px]" : "w-[262px]"
        )}
      >
        <div className="flex h-[72px] items-center justify-between border-b border-[var(--sa-border)] px-4">
          {!collapsed && brand}
          <button
            onClick={() => setCollapsed((v) => !v)}
            aria-label="Rétracter le menu"
            className="rounded-lg p-1.5 text-[var(--sa-muted)] transition-colors hover:bg-[var(--sa-surface-2)] hover:text-[var(--sa-text)]"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        {navContent(collapsed)}

        <div className="border-t border-[var(--sa-border)] p-3">
          <div className={cn("flex items-center gap-2.5", collapsed && "justify-center")}>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--sa-primary)]/20 text-[11px] font-bold text-[var(--sa-primary-soft)]">
              {initials(user.name || "SA")}
            </span>
            {!collapsed && (
              <div className="min-w-0">
                <p className="truncate text-[12.5px] font-semibold">{user.name}</p>
                <p className="truncate text-[10px] text-[var(--sa-muted)]">Propriétaire de la plateforme</p>
              </div>
            )}
          </div>
          {!collapsed && (
            <div className="mt-3 flex items-center gap-2">
              <button
                onClick={toggleTheme}
                className="sa-btn sa-btn-ghost flex-1 !px-2 !py-1.5 !text-[11px]"
              >
                {theme === "dark" ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
                {theme === "dark" ? "Clair" : "Sombre"}
              </button>
              <Link to="/" preload={false} className="sa-btn sa-btn-ghost !px-2 !py-1.5" title="Quitter l'espace">
                <LogOut className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
        </div>
      </aside>

      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[var(--sa-border)] bg-[var(--sa-surface)]/95 px-4 backdrop-blur lg:hidden">
        <button
          onClick={() => setDrawer(true)}
          aria-label="Ouvrir le menu"
          className="rounded-lg border border-[var(--sa-border)] p-2 text-[var(--sa-text)]"
        >
          <Menu className="h-5 w-5" />
        </button>
        {brand}
        <button onClick={toggleTheme} aria-label="Changer de thème" className="rounded-lg border border-[var(--sa-border)] p-2">
          {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </header>

      {drawer && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/60" onClick={() => setDrawer(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-[280px] flex-col border-r border-[var(--sa-border)] bg-[var(--sa-surface)]">
            <div className="flex h-16 items-center justify-between border-b border-[var(--sa-border)] px-4">
              {brand}
              <button onClick={() => setDrawer(false)} aria-label="Fermer le menu" className="p-1.5 text-[var(--sa-muted)]">
                <X className="h-5 w-5" />
              </button>
            </div>
            {navContent(false)}
          </aside>
        </div>
      )}

      <main className={cn("min-h-screen transition-all duration-300", collapsed ? "lg:pl-[76px]" : "lg:pl-[262px]")}>
        <div className="mx-auto w-full max-w-[1320px] px-4 py-6 sm:px-6 lg:px-10 lg:py-9">{children}</div>
      </main>

      <Link
        to="/super-admin/creer-academie"
        preload={false}
        className="fixed bottom-5 right-5 z-30 hidden items-center gap-2 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#3B82F6] px-4 py-3 text-[12.5px] font-semibold text-white shadow-[0_12px_30px_-10px_rgba(124,58,237,0.9)] transition-transform hover:scale-[1.03] lg:inline-flex"
      >
        <ExternalLink className="h-4 w-4" /> Créer une académie
      </Link>
    </div>
  );
}
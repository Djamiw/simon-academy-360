import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Menu, X, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Image } from "@/components/ui/image";
import { AcademyLink, useAcademyTheme } from "@/components/academy/AcademyThemeContext";

const NAV = [
  { label: "Accueil", kind: "home" },
  { label: "Formations", kind: "formations" },
  { label: "Conférences", kind: "conferences" },
  { label: "Bibliothèque", kind: "bibliotheque" },
  { label: "À propos", kind: "apropos" },
];

export default function SiteHeader() {
  const { isDefault, embedded, nav, brand } = useAcademyTheme();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const items = nav ?? NAV;

  useEffect(() => {
    if (embedded) return undefined;
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [embedded]);

  return (
    <header
      className={cn(
        "z-50 transition-all duration-500",
        embedded ? "relative" : "fixed inset-x-0 top-0",
        scrolled ? "border-b border-academy-fg/10 bg-academy-deep/85 backdrop-blur-xl" : "bg-transparent"
      )}
    >
      <div className="mx-auto flex h-[74px] max-w-[1240px] items-center justify-between px-5 sm:px-8">
        {isDefault ? (
          <AcademyLink kind="home" className="group flex items-baseline gap-1.5" onClick={() => setOpen(false)}>
            <span className="font-display text-[19px] tracking-tight text-academy-fg">Simon Academy</span>
            <span className="font-display text-[19px] italic text-academy-accent transition-opacity group-hover:opacity-80">
              360°
            </span>
          </AcademyLink>
        ) : (
          <AcademyLink kind="home" className="flex items-center gap-2.5" onClick={() => setOpen(false)}>
            {brand?.logo ? (
              <Image src={brand.logo} alt={brand.name} className="h-9 w-9 rounded-xl" fittingType="fit" />
            ) : (
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-academy-accent font-display text-[16px] font-semibold text-academy-deep">
                {(brand?.name || "A").slice(0, 1).toUpperCase()}
              </span>
            )}
            <span className="font-display text-[19px] tracking-tight text-academy-fg">{brand?.name}</span>
          </AcademyLink>
        )}

        <nav className="hidden items-center gap-8 lg:flex">
          {items.map((item) => (
            <AcademyLink
              key={item.kind}
              kind={item.kind}
              {...(isDefault
                ? { activeOptions: { exact: item.kind === "home" }, activeProps: { className: "text-academy-fg" } }
                : {})}
              className="text-[13.5px] font-medium tracking-wide text-academy-muted/75 transition-colors hover:text-academy-fg"
            >
              {item.label}
            </AcademyLink>
          ))}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <Link
            to="/login"
            className="rounded-full px-4 py-2 text-[13.5px] font-medium text-academy-muted/80 transition-colors hover:text-academy-fg"
          >
            Connexion
          </Link>
          <AcademyLink
            kind="rejoindre"
            className="group inline-flex items-center gap-2 rounded-full bg-academy-accent px-5 py-2.5 text-[13.5px] font-semibold text-academy-deep transition-all hover:bg-academy-accentSoft hover:shadow-[0_0_30px_-8px_rgba(241,198,127,0.7)]"
          >
            Rejoindre l'académie
            <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </AcademyLink>
        </div>

        <button
          onClick={() => setOpen((v) => !v)}
          aria-label="Menu"
          className="rounded-full border border-academy-fg/15 p-2.5 text-academy-fg lg:hidden"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-academy-fg/10 bg-academy-deep/95 px-5 pb-7 pt-3 backdrop-blur-xl lg:hidden">
          <div className="flex flex-col">
            {items.map((item) => (
              <AcademyLink
                key={item.kind}
                kind={item.kind}
                onClick={() => setOpen(false)}
                className="border-b border-academy-fg/5 py-3.5 text-[15px] text-academy-muted/85"
              >
                {item.label}
              </AcademyLink>
            ))}
          </div>
          <div className="mt-6 flex flex-col gap-3">
            <Link
              to="/login"
              onClick={() => setOpen(false)}
              className="rounded-full border border-academy-fg/15 py-3 text-center text-sm font-medium text-academy-fg"
            >
              Connexion
            </Link>
            <AcademyLink
              kind="rejoindre"
              onClick={() => setOpen(false)}
              className="rounded-full bg-academy-accent py-3 text-center text-sm font-semibold text-academy-deep"
            >
              Rejoindre l'académie
            </AcademyLink>
          </div>
        </div>
      )}
    </header>
  );
}
import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Menu, X, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV = [
  { label: "Accueil", to: "/" },
  { label: "Formations", to: "/formations" },
  { label: "Conférences", to: "/conferences" },
  { label: "Bibliothèque", to: "/bibliotheque" },
  { label: "À propos", to: "/a-propos" },
];

export default function SiteHeader() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-all duration-500",
        scrolled ? "border-b border-white/10 bg-forest-950/85 backdrop-blur-xl" : "bg-transparent"
      )}
    >
      <div className="mx-auto flex h-[74px] max-w-[1240px] items-center justify-between px-5 sm:px-8">
        <Link to="/" className="group flex items-baseline gap-1.5" onClick={() => setOpen(false)}>
          <span className="font-display text-[19px] tracking-tight text-ivory">Simon Academy</span>
          <span className="font-display text-[19px] italic text-gold transition-opacity group-hover:opacity-80">
            360°
          </span>
        </Link>

        <nav className="hidden items-center gap-8 lg:flex">
          {NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              activeOptions={{ exact: item.to === "/" }}
              className="text-[13.5px] font-medium tracking-wide text-mist/75 transition-colors hover:text-ivory"
              activeProps={{ className: "text-ivory" }}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <Link
            to="/login"
            className="rounded-full px-4 py-2 text-[13.5px] font-medium text-mist/80 transition-colors hover:text-ivory"
          >
            Connexion
          </Link>
          <Link
            to="/rejoindre"
            className="group inline-flex items-center gap-2 rounded-full bg-gold px-5 py-2.5 text-[13.5px] font-semibold text-forest-950 transition-all hover:bg-gold-soft hover:shadow-[0_0_30px_-8px_rgba(241,198,127,0.7)]"
          >
            Rejoindre l'académie
            <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
        </div>

        <button
          onClick={() => setOpen((v) => !v)}
          aria-label="Menu"
          className="rounded-full border border-white/15 p-2.5 text-ivory lg:hidden"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-white/10 bg-forest-950/97 px-5 pb-7 pt-3 backdrop-blur-xl lg:hidden">
          <div className="flex flex-col">
            {NAV.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setOpen(false)}
                className="border-b border-white/5 py-3.5 text-[15px] text-mist/85"
              >
                {item.label}
              </Link>
            ))}
          </div>
          <div className="mt-6 flex flex-col gap-3">
            <Link
              to="/login"
              onClick={() => setOpen(false)}
              className="rounded-full border border-white/15 py-3 text-center text-sm font-medium text-ivory"
            >
              Connexion
            </Link>
            <Link
              to="/rejoindre"
              onClick={() => setOpen(false)}
              className="rounded-full bg-gold py-3 text-center text-sm font-semibold text-forest-950"
            >
              Rejoindre l'académie
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
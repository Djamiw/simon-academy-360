import { Link } from "@tanstack/react-router";
import { MapPin, Globe, Phone, Mail } from "lucide-react";
import { AcademyLink, useAcademyTheme } from "@/components/academy/AcademyThemeContext";

// Pied de page partagé. Sans académie tierce, il reproduit exactement le pied
// de page de Simon Academy ; pour une autre académie, il n'affiche que ses
// propres informations.
export default function SiteFooter() {
  const { isDefault, academy, nav } = useAcademyTheme();

  if (isDefault) {
    return (
      <footer className="border-t border-academy-fg/10 bg-academy-deep">
        <div className="mx-auto max-w-[1240px] px-5 py-16 sm:px-8">
          <div className="grid gap-12 md:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
            <div>
              <p className="font-display text-xl text-academy-fg">
                Simon Academy <span className="italic text-academy-accent">360°</span>
              </p>
              <p className="mt-4 max-w-xs text-sm leading-relaxed text-academy-muted/60">
                Une académie de transformation pour celles et ceux qui refusent de rester spectateurs
                de leur propre vie.
              </p>
            </div>

            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-academy-accent/70">
                Apprendre
              </p>
              <ul className="mt-5 space-y-3 text-sm text-academy-muted/65">
                <li><Link to="/formations" className="hover:text-academy-fg">Catalogue</Link></li>
                <li><Link to="/conferences" className="hover:text-academy-fg">Conférences</Link></li>
                <li><Link to="/live" className="hover:text-academy-fg">Live Academy</Link></li>
                <li><Link to="/bibliotheque" className="hover:text-academy-fg">Bibliothèque</Link></li>
              </ul>
            </div>

            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-academy-accent/70">
                Académie
              </p>
              <ul className="mt-5 space-y-3 text-sm text-academy-muted/65">
                <li><Link to="/a-propos" className="hover:text-academy-fg">Le coach</Link></li>
                <li><Link to="/rejoindre" className="hover:text-academy-fg">Rejoindre</Link></li>
                <li><Link to="/demo" className="hover:text-academy-fg">Espaces de démonstration</Link></li>
                <li><Link to="/login" className="hover:text-academy-fg">Connexion</Link></li>
              </ul>
            </div>

            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-academy-accent/70">
                Nous trouver
              </p>
              <ul className="mt-5 space-y-3 text-sm text-academy-muted/65">
                <li className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-academy-accent/70" />
                  Ouagadougou, Burkina Faso
                </li>
                <li className="flex items-center gap-2.5">
                  <Globe className="h-4 w-4 shrink-0 text-academy-accent/70" />
                  www.richessemassife.com
                </li>
                <li className="flex items-center gap-2.5">
                  <Phone className="h-4 w-4 shrink-0 text-academy-accent/70" />
                  +226 77 07 68 68
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-14 flex flex-col gap-3 border-t border-academy-fg/10 pt-7 text-xs text-academy-muted/45 sm:flex-row sm:items-center sm:justify-between">
            <p>© 2026 Simon Academy 360° · Coach Simon Ouédraogo.</p>
            <p>Aucun paiement réel n'est effectué sur cette plateforme.</p>
          </div>
        </div>
      </footer>
    );
  }

  const links = (nav ?? []).filter((n) => ["formations", "conferences", "bibliotheque", "apropos"].includes(n.kind));
  const place = [academy?.city, academy?.country].filter(Boolean).join(", ");

  return (
    <footer className="border-t border-academy-fg/10 bg-academy-deep">
      <div className="mx-auto max-w-[1240px] px-5 py-14 sm:px-8">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1.2fr]">
          <div>
            <p className="font-display text-xl text-academy-fg">{academy?.name}</p>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-academy-muted/65">
              {academy?.tagline || academy?.description || ""}
            </p>
          </div>

          {links.length > 0 && (
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-academy-accent/70">Découvrir</p>
              <ul className="mt-5 space-y-3 text-sm text-academy-muted/70">
                {links.map((l) => (
                  <li key={l.kind}>
                    <AcademyLink kind={l.kind} className="hover:text-academy-fg">
                      {l.label}
                    </AcademyLink>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-academy-accent/70">Contact</p>
            <ul className="mt-5 space-y-3 text-sm text-academy-muted/70">
              {place && (
                <li className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-academy-accent/70" />
                  {place}
                </li>
              )}
              {academy?.contact_email && (
                <li className="flex items-center gap-2.5">
                  <Mail className="h-4 w-4 shrink-0 text-academy-accent/70" />
                  <a href={`mailto:${academy.contact_email}`} className="hover:text-academy-fg">
                    {academy.contact_email}
                  </a>
                </li>
              )}
              {academy?.contact_phone && (
                <li className="flex items-center gap-2.5">
                  <Phone className="h-4 w-4 shrink-0 text-academy-accent/70" />
                  <a href={`tel:${academy.contact_phone.replace(/\s+/g, "")}`} className="hover:text-academy-fg">
                    {academy.contact_phone}
                  </a>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t border-academy-fg/10 pt-6 text-xs text-academy-muted/50 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 {academy?.name}{academy?.coach_name ? ` · ${academy.coach_name}` : ""}.</p>
          <p>Plateforme propulsée par MentorIA.</p>
        </div>
      </div>
    </footer>
  );
}
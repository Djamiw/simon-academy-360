import { Link } from "@tanstack/react-router";
import { MapPin, Mail, Phone } from "lucide-react";

export default function SiteFooter() {
  return (
    <footer className="border-t border-white/10 bg-forest-950">
      <div className="mx-auto max-w-[1240px] px-5 py-16 sm:px-8">
        <div className="grid gap-12 md:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
          <div>
            <p className="font-display text-xl text-ivory">
              Simon Academy <span className="italic text-gold">360°</span>
            </p>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-mist/60">
              Une académie de transformation pour celles et ceux qui refusent de rester spectateurs
              de leur propre vie.
            </p>
          </div>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-gold/70">
              Apprendre
            </p>
            <ul className="mt-5 space-y-3 text-sm text-mist/65">
              <li><Link to="/formations" className="hover:text-ivory">Catalogue</Link></li>
              <li><Link to="/conferences" className="hover:text-ivory">Conférences</Link></li>
              <li><Link to="/live" className="hover:text-ivory">Live Academy</Link></li>
              <li><Link to="/bibliotheque" className="hover:text-ivory">Bibliothèque</Link></li>
            </ul>
          </div>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-gold/70">
              Académie
            </p>
            <ul className="mt-5 space-y-3 text-sm text-mist/65">
              <li><Link to="/a-propos" className="hover:text-ivory">Le coach</Link></li>
              <li><Link to="/rejoindre" className="hover:text-ivory">Rejoindre</Link></li>
              <li><Link to="/demo" className="hover:text-ivory">Espaces de démonstration</Link></li>
              <li><Link to="/login" className="hover:text-ivory">Connexion</Link></li>
            </ul>
          </div>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-gold/70">
              Nous trouver
            </p>
            <ul className="mt-5 space-y-3 text-sm text-mist/65">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold/70" />
                Avenue Kwamé N'Krumah, Ouagadougou, Burkina Faso
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-gold/70" />
                contact@simonacademy360.bf
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-gold/70" />
                +226 25 30 00 00
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-3 border-t border-white/10 pt-7 text-xs text-mist/45 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 Simon Academy 360°. Prototype de démonstration — données fictives.</p>
          <p>Aucun paiement réel n'est effectué sur cette plateforme.</p>
        </div>
      </div>
    </footer>
  );
}
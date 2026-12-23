import { Link } from "@tanstack/react-router";
import { GraduationCap, Briefcase, Building2, RefreshCw } from "lucide-react";
import Reveal from "@/components/site/Reveal";
import { AUDIENCES } from "@/lib/sampleContent";

const ICONS = {
  etudiants: GraduationCap,
  entrepreneurs: Briefcase,
  cadres: Building2,
  reconversion: RefreshCw,
};

export default function AudienceSection() {
  return (
    <Reveal>
      <div className="grid gap-px overflow-hidden rounded-3xl border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-4">
        {AUDIENCES.map((a) => {
          const Icon = ICONS[a.key];
          return (
            <div key={a.key} className="group bg-forest-900 p-7 transition-colors hover:bg-forest-800/60">
              <span className="flex h-11 w-11 items-center justify-center rounded-full border border-gold/25 text-gold">
                <Icon className="h-5 w-5" strokeWidth={1.6} />
              </span>
              <h3 className="mt-5 font-display text-[17px] leading-snug text-ivory">{a.label}</h3>
              <p className="mt-3 text-[12.5px] leading-relaxed text-mist/60">{a.promise}</p>
              <p className="mt-3 text-[11.5px] leading-relaxed text-mist/35">{a.detail}</p>
            </div>
          );
        })}
      </div>
    </Reveal>
  );
}

export function AudienceCta() {
  return (
    <div className="mt-8 text-center">
      <Link
        to="/rejoindre"
        className="inline-flex items-center gap-2 rounded-full border border-gold/40 px-6 py-3 text-[13px] font-semibold text-gold transition-colors hover:bg-gold hover:text-forest-950"
      >
        Trouver le parcours adapté à ma situation
      </Link>
    </div>
  );
}
import { GraduationCap, Briefcase, Building2, RefreshCw, Sparkles } from "lucide-react";
import Reveal from "@/components/site/Reveal";
import { AcademyLink } from "@/components/academy/AcademyThemeContext";
import { AUDIENCES } from "@/lib/sampleContent";

const ICONS = {
  etudiants: GraduationCap,
  entrepreneurs: Briefcase,
  cadres: Building2,
  reconversion: RefreshCw,
};

export default function AudienceSection({ items = AUDIENCES }) {
  if (!items.length) return null;
  return (
    <Reveal>
      <div className="grid gap-px overflow-hidden rounded-3xl border border-academy-fg/10 bg-academy-fg/10 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((a) => {
          const Icon = ICONS[a.key] || Sparkles;
          return (
            <div key={a.key} className="group bg-academy-bg p-7 transition-colors hover:bg-academy-surface/60">
              <span className="flex h-11 w-11 items-center justify-center rounded-full border border-academy-accent/25 text-academy-accent">
                <Icon className="h-5 w-5" strokeWidth={1.6} />
              </span>
              <h3 className="mt-5 font-display text-[17px] leading-snug text-academy-fg">{a.label}</h3>
              <p className="mt-3 text-[12.5px] leading-relaxed text-academy-muted/65">{a.promise}</p>
              {a.detail && <p className="mt-3 text-[11.5px] leading-relaxed text-academy-muted/40">{a.detail}</p>}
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
      <AcademyLink
        kind="rejoindre"
        className="inline-flex items-center gap-2 rounded-full border border-academy-accent/40 px-6 py-3 text-[13px] font-semibold text-academy-accent transition-colors hover:bg-academy-accent hover:text-academy-deep"
      >
        Trouver le parcours adapté à ma situation
      </AcademyLink>
    </div>
  );
}
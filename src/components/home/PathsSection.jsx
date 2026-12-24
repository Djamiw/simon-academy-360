import { ArrowRight } from "lucide-react";
import Reveal from "@/components/site/Reveal";
import { AcademyLink } from "@/components/academy/AcademyThemeContext";

export default function PathsSection({ paths }) {
  return (
    <div className="grid gap-5 md:grid-cols-3">
      {paths.map((path, i) => (
        <Reveal key={path.title} delay={i * 0.08}>
          <AcademyLink
            kind="rejoindre"
            className="group relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-academy-fg/10 bg-academy-surface/50 p-7 transition-all duration-500 hover:border-academy-accent/35 hover:bg-academy-surface/80"
          >
            <div
              className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full opacity-0 blur-3xl transition-opacity duration-500 group-hover:opacity-40"
              style={{ background: path.color || "rgb(var(--ac-accent))" }}
            />
            <div>
              {path.duration && (
                <p className="font-data text-[11px] uppercase tracking-[0.22em] text-academy-accent/70">
                  {path.duration}
                </p>
              )}
              <h3 className="mt-4 font-display text-xl leading-snug text-academy-fg">{path.title}</h3>
              {path.description && (
                <p className="mt-3 text-[13px] leading-relaxed text-academy-muted/65">{path.description}</p>
              )}
            </div>
            <div className="mt-7 flex items-center justify-between">
              <span className="text-[11.5px] text-academy-muted/50">
                {path.steps ? `${path.steps} étapes guidées` : ""}
              </span>
              <span className="flex h-9 w-9 items-center justify-center rounded-full border border-academy-fg/15 text-academy-accent transition-colors group-hover:border-academy-accent/50">
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </span>
            </div>
          </AcademyLink>
        </Reveal>
      ))}
    </div>
  );
}
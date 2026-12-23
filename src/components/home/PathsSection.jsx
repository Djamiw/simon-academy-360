import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import Reveal from "@/components/site/Reveal";

export default function PathsSection({ paths }) {
  return (
    <div className="grid gap-5 md:grid-cols-3">
      {paths.map((path, i) => (
        <Reveal key={path.title} delay={i * 0.08}>
          <Link
            to="/rejoindre"
            className="group relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-forest-800/40 p-7 transition-all duration-500 hover:border-gold/35 hover:bg-forest-800/70"
          >
            <div
              className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full opacity-0 blur-3xl transition-opacity duration-500 group-hover:opacity-40"
              style={{ background: path.color }}
            />
            <div>
              <p className="font-data text-[11px] uppercase tracking-[0.22em] text-gold/70">
                {path.duration}
              </p>
              <h3 className="mt-4 font-display text-xl leading-snug text-ivory">{path.title}</h3>
              <p className="mt-3 text-[13px] leading-relaxed text-mist/60">{path.description}</p>
            </div>
            <div className="mt-7 flex items-center justify-between">
              <span className="text-[11.5px] text-mist/45">{path.steps} étapes guidées</span>
              <span className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-gold transition-colors group-hover:border-gold/50">
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </span>
            </div>
          </Link>
        </Reveal>
      ))}
    </div>
  );
}
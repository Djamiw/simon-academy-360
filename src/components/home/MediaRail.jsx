import { BookOpen, Headphones, Play } from "lucide-react";
import { Image } from "@/components/ui/image";
import Rail from "@/components/home/Rail";

const ICONS = { livre: BookOpen, livre_audio: Headphones, podcast: Headphones, video: Play };

export default function MediaRail({ items }) {
  return (
    <Rail>
      {items.map((item) => {
        const Icon = ICONS[item.type] || BookOpen;
        return (
          <article key={item.id} className="w-[210px] shrink-0 snap-start sm:w-[232px]">
            <div className="group relative aspect-[3/4] overflow-hidden rounded-2xl border border-academy-fg/10 bg-academy-surface">
              {item.cover_url ? (
                <Image
                  src={item.cover_url}
                  alt={item.title}
                  className="h-full w-full transition-transform duration-700 group-hover:scale-105"
                />
              ) : (
                <div
                  className="flex h-full w-full items-center justify-center transition-transform duration-700 group-hover:scale-105"
                  style={{
                    background:
                      "radial-gradient(120% 100% at 20% 10%, rgb(var(--ac-accent) / 0.3) 0%, transparent 60%), rgb(var(--ac-surface-2))",
                  }}
                >
                  <span className="font-display text-[38px] leading-none text-academy-accent/80">
                    {(item.title || "R").slice(0, 1).toUpperCase()}
                  </span>
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-academy-deep/95 via-academy-deep/20 to-transparent" />
              <span className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-academy-deep/70 px-2.5 py-1 text-[9.5px] font-semibold uppercase tracking-[0.14em] text-academy-accent backdrop-blur">
                <Icon className="h-3 w-3" />
                {item.type_label || item.type}
              </span>
              <div className="absolute inset-x-3 bottom-3">
                <p className="font-display text-[14.5px] leading-snug text-academy-fg">{item.title}</p>
                {item.author && <p className="mt-1 text-[11px] text-academy-muted/60">{item.author}</p>}
              </div>
            </div>
          </article>
        );
      })}
    </Rail>
  );
}
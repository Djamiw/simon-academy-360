import { BookOpen, Headphones, Play } from "lucide-react";
import Rail from "@/components/home/Rail";

const ICONS = { livre: BookOpen, livre_audio: Headphones, podcast: Headphones, video: Play };

export default function MediaRail({ items }) {
  return (
    <Rail>
      {items.map((item) => {
        const Icon = ICONS[item.type] || BookOpen;
        return (
          <article key={item.id} className="w-[210px] shrink-0 snap-start sm:w-[232px]">
            <div className="group relative aspect-[3/4] overflow-hidden rounded-2xl border border-white/10">
              <img
                src={item.cover_url}
                alt={item.title}
                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-forest-950/95 via-forest-950/20 to-transparent" />
              <span className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-forest-950/70 px-2.5 py-1 text-[9.5px] font-semibold uppercase tracking-[0.14em] text-gold backdrop-blur">
                <Icon className="h-3 w-3" />
                {item.type_label}
              </span>
              <div className="absolute inset-x-3 bottom-3">
                <p className="font-display text-[14.5px] leading-snug text-ivory">{item.title}</p>
                <p className="mt-1 text-[11px] text-mist/55">{item.author}</p>
              </div>
            </div>
          </article>
        );
      })}
    </Rail>
  );
}
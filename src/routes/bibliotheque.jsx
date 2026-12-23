import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { BookOpen, Headphones, Pause, Play, FileText, Video, RotateCcw, RotateCw, Sparkles } from "lucide-react";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import { getLibrary } from "@/lib/publicQueries";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/bibliotheque")({
  loader: async () => getLibrary(),
  component: LibraryPage,
  head: () => ({
    meta: [
      { title: "Bibliothèque intelligente — Simon Academy 360°" },
      { name: "description", content: "Livres, livres audio, podcasts, vidéos et fiches pratiques de l'académie." },
    ],
  }),
});

const TYPES = [
  { key: "Tous", label: "Tout" },
  { key: "livre", label: "Livres" },
  { key: "livre_audio", label: "Livres audio" },
  { key: "podcast", label: "Podcasts" },
  { key: "video", label: "Vidéos" },
  { key: "replay", label: "Replays" },
  { key: "pdf", label: "Documents" },
  { key: "fiche", label: "Fiches" },
];

const ICONS = { livre: BookOpen, livre_audio: Headphones, podcast: Headphones, video: Video, replay: Video, pdf: FileText, fiche: FileText };

function LibraryPage() {
  const { items } = Route.useLoaderData();
  const [type, setType] = useState("Tous");
  const [theme, setTheme] = useState("Tous");
  const [active, setActive] = useState(null);
  const [playing, setPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [speed, setSpeed] = useState(1);

  const themes = ["Tous", ...Array.from(new Set(items.map((i) => i.theme).filter(Boolean)))];
  const filtered = items.filter(
    (i) => (type === "Tous" || i.type === type) && (theme === "Tous" || i.theme === theme)
  );

  const duration = (active?.duration_min ?? 0) * 60;

  useEffect(() => {
    if (!playing || !active) return;
    const id = setInterval(() => setElapsed((e) => (e + speed >= duration ? duration : e + speed)), 1000);
    return () => clearInterval(id);
  }, [playing, active, speed, duration]);

  const open = (item) => {
    setActive(item);
    setElapsed(0);
    setPlaying(true);
  };

  const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

  return (
    <div className="bg-forest-900">
      <SiteHeader />
      <main className={cn("pt-28", active && "pb-28")}>
        <section className="mx-auto max-w-[1240px] px-5 pb-10 sm:px-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.32em] text-gold/80">Bibliothèque</p>
          <h1 className="mt-4 max-w-2xl font-display text-[clamp(2.2rem,5vw,3.6rem)] leading-[1.05] text-ivory">
            Toute la connaissance, <span className="italic text-gold">au même endroit.</span>
          </h1>
          <p className="mt-5 max-w-xl text-[14.5px] leading-relaxed text-mist/60">
            Livres, livres audio, podcasts, replays et fiches pratiques. Reprise de lecture,
            favoris et outils intelligents.
          </p>
        </section>

        <section className="mx-auto max-w-[1240px] px-5 pb-16 sm:px-8">
          <div className="flex flex-wrap gap-2">
            {TYPES.map((t) => (
              <button
                key={t.key}
                onClick={() => setType(t.key)}
                className={cn(
                  "rounded-full border px-3.5 py-1.5 text-[11.5px] transition-colors",
                  type === t.key ? "border-gold bg-gold text-forest-950" : "border-white/15 text-mist/60 hover:text-ivory"
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {themes.map((t) => (
              <button
                key={t}
                onClick={() => setTheme(t)}
                className={cn(
                  "rounded-full px-3 py-1 text-[11px] transition-colors",
                  theme === t ? "bg-white/15 text-ivory" : "text-mist/45 hover:text-ivory"
                )}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="mt-8 grid gap-x-5 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">
            {filtered.map((item) => {
              const Icon = ICONS[item.type] || BookOpen;
              return (
                <button key={item.id} onClick={() => open(item)} className="group text-left">
                  <div className="relative aspect-[3/4] overflow-hidden rounded-2xl border border-white/10">
                    <img
                      src={item.cover_url}
                      alt={item.title}
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-forest-950/90 to-transparent" />
                    <span className="absolute left-2.5 top-2.5 flex items-center gap-1 rounded-full bg-forest-950/70 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-gold backdrop-blur">
                      <Icon className="h-2.5 w-2.5" /> {item.type_label}
                    </span>
                    <span className="absolute inset-x-0 bottom-2.5 flex justify-center opacity-0 transition-opacity group-hover:opacity-100">
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gold text-forest-950">
                        <Play className="h-4 w-4 fill-current" />
                      </span>
                    </span>
                  </div>
                  <p className="mt-2.5 line-clamp-2 font-display text-[13.5px] leading-snug text-ivory">{item.title}</p>
                  <p className="mt-1 text-[10.5px] text-mist/45">
                    {item.author} {item.duration_min ? `· ${item.duration_min} min` : ""}
                  </p>
                </button>
              );
            })}
          </div>

          {!filtered.length && (
            <p className="mt-12 rounded-2xl border border-dashed border-white/15 p-12 text-center text-[13px] text-mist/45">
              Aucun contenu pour ce filtre.
            </p>
          )}
        </section>

        <section className="border-t border-white/10 bg-forest-950">
          <div className="mx-auto max-w-[1240px] px-5 py-14 sm:px-8">
            <h2 className="font-display text-2xl text-ivory">
              Fonctions intelligentes <span className="italic text-gold">de la bibliothèque</span>
            </h2>
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                ["Résumer un livre", "L'essentiel en 10 points clés."],
                ["Expliquer un passage", "Une notion obscure, reformulée simplement."],
                ["Générer une fiche", "Fiche de révision prête à réviser."],
                ["Retrouver une séquence", "La minute précise d'une vidéo."],
              ].map(([title, desc]) => (
                <div key={title} className="rounded-2xl border border-white/10 bg-forest-900/40 p-5">
                  <Sparkles className="h-4 w-4 text-gold/80" />
                  <p className="mt-3 text-[13px] font-semibold text-ivory">{title}</p>
                  <p className="mt-1.5 text-[11.5px] leading-relaxed text-mist/50">{desc}</p>
                </div>
              ))}
            </div>
            <p className="mt-4 text-[11px] text-mist/30">
              Ces fonctions s'appuient sur le mentor IA et restent en mode démonstration dans ce prototype.
            </p>
          </div>
        </section>
      </main>

      {active && (
        <div className="fixed inset-x-0 bottom-0 z-50 border-t border-white/15 bg-forest-950/95 backdrop-blur-xl">
          <div className="mx-auto flex max-w-[1240px] flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:px-8">
            <div className="flex min-w-0 items-center gap-3 sm:w-64">
              <img src={active.cover_url} alt="" className="h-12 w-12 shrink-0 rounded-lg object-cover" />
              <div className="min-w-0">
                <p className="truncate text-[12.5px] font-semibold text-ivory">{active.title}</p>
                <p className="truncate text-[10.5px] text-mist/45">{active.author}</p>
              </div>
            </div>
            <div className="flex flex-1 items-center gap-3">
              <button onClick={() => setElapsed((e) => Math.max(0, e - 15))} className="text-mist/60 hover:text-ivory" aria-label="Reculer">
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                onClick={() => setPlaying((p) => !p)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-gold text-forest-950"
                aria-label="Lecture"
              >
                {playing ? <Pause className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 fill-current" />}
              </button>
              <button onClick={() => setElapsed((e) => Math.min(duration, e + 15))} className="text-mist/60 hover:text-ivory" aria-label="Avancer">
                <RotateCw className="h-4 w-4" />
              </button>
              <span className="font-data text-[10.5px] text-mist/50">{mmss(elapsed)}</span>
              <input
                type="range"
                min={0}
                max={duration || 1}
                value={elapsed}
                onChange={(e) => setElapsed(Number(e.target.value))}
                className="h-1 flex-1 accent-[#F1C67F]"
              />
              <span className="font-data text-[10.5px] text-mist/50">{mmss(duration)}</span>
            </div>
            <div className="flex items-center gap-2">
              {[1, 1.25, 1.5, 2].map((s) => (
                <button
                  key={s}
                  onClick={() => setSpeed(s)}
                  className={cn("rounded px-1.5 py-0.5 text-[10.5px]", speed === s ? "bg-gold text-forest-950" : "text-mist/50")}
                >
                  {s}×
                </button>
              ))}
              <button onClick={() => { setActive(null); setPlaying(false); }} className="ml-2 text-[11px] text-mist/50 hover:text-ivory">
                Fermer
              </button>
            </div>
          </div>
          <p className="pb-2 text-center text-[9.5px] uppercase tracking-[0.18em] text-mist/25">
            Lecture de démonstration — flux audio réel à connecter
          </p>
        </div>
      )}
      <SiteFooter />
    </div>
  );
}
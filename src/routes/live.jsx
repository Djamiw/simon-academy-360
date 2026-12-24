import { createFileRoute, Link } from "@tanstack/react-router";
import { Radio, Users, MessageSquare, Send, Sparkles, Play } from "lucide-react";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import { getLiveSpace } from "@/lib/publicQueries";
import { shortDate } from "@/lib/format";

export const Route = createFileRoute("/live")({
  loader: async () => getLiveSpace(),
  component: LivePage,
  head: () => ({
    meta: [
      { title: "Live Academy — Simon Academy 360°" },
      { name: "description", content: "Lives en direct, masterclass privées, questions-réponses et replays de l'académie." },
    ],
  }),
});

const CHAT = [
  { name: "Aminata", text: "Bonjour Coach depuis Bobo-Dioulasso !" },
  { name: "Issouf", text: "La partie sur les 90 jours est très concrète." },
  { name: "Fatoumata", text: "Peut-on avoir le modèle de plan financier ?" },
  { name: "Yacouba", text: "Merci pour la clarté, c'est la première fois que je comprends." },
];

function LivePage() {
  const { lives } = Route.useLoaderData();
  const live = lives.find((l) => l.status === "en direct");
  const upcoming = lives.filter((l) => l.status === "à venir");
  const replays = lives.filter((l) => l.status === "replay");

  return (
    <div className="bg-forest-900">
      <SiteHeader />
      <main className="pt-28">
        <section className="mx-auto max-w-[1240px] px-5 pb-10 sm:px-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.32em] text-gold/80">Live Academy</p>
          <h1 className="mt-4 max-w-2xl font-display text-[clamp(2.2rem,5vw,3.6rem)] leading-[1.05] text-ivory">
            Apprendre <span className="italic text-gold">en direct.</span>
          </h1>
        </section>

        {live ? (
          <section className="mx-auto max-w-[1240px] px-5 pb-16 sm:px-8">
            <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
              <div>
                <div className="relative aspect-video overflow-hidden rounded-3xl border border-white/10 bg-forest-950">
                  <img src={live.cover_url} alt="" className="h-full w-full object-cover opacity-40" />
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="flex items-center gap-2 rounded-full bg-red-500/90 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-white">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" /> En direct
                    </span>
                    <p className="mt-4 max-w-md px-6 text-center font-display text-2xl text-ivory">{live.title}</p>
                    <p className="mt-2 text-[12px] text-mist/60">{live.host}</p>
                    <p className="mt-5 text-[10.5px] uppercase tracking-[0.2em] text-gold/60">
                      Diffusion simulée — infrastructure vidéo non connectée
                    </p>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-4 text-[12px] text-mist/55">
                  <span className="flex items-center gap-2"><Users className="h-4 w-4 text-gold/70" />{live.participants} participants</span>
                  <span className="flex items-center gap-2"><Radio className="h-4 w-4 text-gold/70" />Salle immersive</span>
                </div>
              </div>

              <div className="flex flex-col rounded-3xl border border-white/10 bg-forest-900/50">
                <div className="border-b border-white/10 px-5 py-3.5">
                  <p className="flex items-center gap-2 text-[12.5px] font-semibold text-ivory">
                    <MessageSquare className="h-4 w-4 text-gold" /> Chat du direct
                  </p>
                </div>
                <div className="flex-1 space-y-3 px-5 py-4">
                  {CHAT.map((m) => (
                    <div key={m.name + m.text} className="text-[12.5px]">
                      <span className="font-semibold text-gold/80">{m.name}</span>
                      <span className="ml-2 text-mist/60">{m.text}</span>
                    </div>
                  ))}
                </div>
                <div className="border-t border-white/10 p-3">
                  <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-forest-950/60 px-3 py-2">
                    <input
                      placeholder="Écrire un message…"
                      className="min-w-0 flex-1 bg-transparent text-[12.5px] text-ivory placeholder:text-mist/30 focus:outline-none"
                    />
                    <Send className="h-4 w-4 text-gold/70" />
                  </div>
                  <p className="mt-2 text-center text-[9.5px] uppercase tracking-[0.16em] text-mist/25">
                    Chat de démonstration
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              {[
                ["Sondage", "Quel sujet voulez-vous approfondir ?", ["Trouver des clients", "Fixer ses prix", "Gérer sa trésorerie"]],
                ["Questions", "12 questions en attente de réponse", ["Les 3 plus votées seront traitées en fin de session"]],
                ["Résumé intelligent", "Généré à la fin du direct", ["Points clés, décisions et actions à retenir"]],
              ].map(([title, sub, options]) => (
                <div key={title} className="rounded-2xl border border-white/10 bg-forest-900/40 p-5">
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-gold/70">{title}</p>
                  <p className="mt-2 text-[13px] text-ivory">{sub}</p>
                  <ul className="mt-3 space-y-1.5">
                    {options.map((o) => (
                      <li key={o} className="rounded-lg border border-white/10 px-3 py-1.5 text-[11.5px] text-mist/55">{o}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        ) : (
          <section className="mx-auto max-w-[1240px] px-5 pb-16 sm:px-8">
            <div className="rounded-3xl border border-dashed border-white/15 p-14 text-center">
              <p className="font-display text-xl text-ivory">Aucun live en cours</p>
              <p className="mt-2 text-[13px] text-mist/50">Découvrez les prochains rendez-vous ci-dessous.</p>
            </div>
          </section>
        )}

        <section className="mx-auto max-w-[1240px] px-5 pb-16 sm:px-8">
          <h2 className="font-display text-2xl text-ivory">Prochains rendez-vous</h2>
          {!upcoming.length && (
            <p className="mt-5 rounded-2xl border border-dashed border-white/15 p-8 text-center text-[13px] text-mist/45">
              Les prochains lives seront annoncés ici.
            </p>
          )}
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {upcoming.map((l) => (
              <div key={l.id} className="rounded-2xl border border-white/10 bg-forest-900/40 p-5">
                <p className="text-[10.5px] uppercase tracking-[0.16em] text-gold/70">{shortDate(l.starts_at)}</p>
                <p className="mt-2 font-display text-[15px] leading-snug text-ivory">{l.title}</p>
                <p className="mt-2 text-[11.5px] text-mist/50">{l.host}</p>
                {l.is_private && (
                  <span className="mt-3 inline-block rounded-full bg-purple-400/10 px-2 py-0.5 text-[9.5px] font-semibold uppercase tracking-wider text-purple-300/80">
                    Masterclass privée
                  </span>
                )}
              </div>
            ))}
          </div>

          <h2 className="mt-14 font-display text-2xl text-ivory">Replays</h2>
          {!replays.length && (
            <p className="mt-5 rounded-2xl border border-dashed border-white/15 p-8 text-center text-[13px] text-mist/45">
              Les replays des conférences seront publiés ici.
            </p>
          )}
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {replays.map((l) => (
              <div key={l.id} className="group relative overflow-hidden rounded-2xl border border-white/10">
                <div className="relative aspect-video">
                  <img src={l.cover_url} alt="" className="h-full w-full object-cover opacity-70 transition-transform duration-700 group-hover:scale-105" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gold/90 text-forest-950">
                      <Play className="h-4 w-4 fill-current" />
                    </span>
                  </div>
                </div>
                <div className="bg-forest-900/60 p-4">
                  <p className="font-display text-[14px] leading-snug text-ivory">{l.title}</p>
                  <p className="mt-1 text-[11px] text-mist/45">{l.participants} vues · {shortDate(l.starts_at)}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-12 rounded-2xl border border-gold/25 bg-gold/[0.06] p-6 text-center">
            <Sparkles className="mx-auto h-5 w-5 text-gold" />
            <p className="mt-3 font-display text-lg text-ivory">Les lives sont réservés aux membres</p>
            <p className="mx-auto mt-2 max-w-md text-[12.5px] text-mist/55">
              Rejoignez l'académie pour participer aux directs, poser vos questions et accéder aux
              replays complets.
            </p>
            <Link to="/rejoindre" className="mt-4 inline-block rounded-full bg-gold px-5 py-2.5 text-[12.5px] font-semibold text-forest-950">
              Rejoindre l'académie
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
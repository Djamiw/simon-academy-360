import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarDays, MapPin, ArrowRight } from "lucide-react";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import { getEvents } from "@/lib/publicQueries";
import { fcfa, shortDate } from "@/lib/format";

export const Route = createFileRoute("/conferences/")({
  loader: async () => getEvents(),
  component: EventsPage,
  head: () => ({
    meta: [
      { title: "Conférences & événements — Simon Academy 360°" },
      { name: "description", content: "Conférences, masterclass et ateliers à Ouagadougou et en ligne. Billetterie en FCFA, mobile money ou carte." },
    ],
  }),
});

function EventsPage() {
  const { events } = Route.useLoaderData();
  const upcoming = events.filter((e) => new Date(e.date) >= new Date());
  const past = events.filter((e) => new Date(e.date) < new Date());

  return (
    <div className="bg-forest-900">
      <SiteHeader />
      <main className="pt-28">
        <section className="mx-auto max-w-[1240px] px-5 pb-12 sm:px-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.32em] text-gold/80">Conférences</p>
          <h1 className="mt-4 max-w-2xl font-display text-[clamp(2.2rem,5vw,3.6rem)] leading-[1.05] text-ivory">
            Des salles pleines, <span className="italic text-gold">des vies changées.</span>
          </h1>
          <p className="mt-5 max-w-xl text-[14.5px] leading-relaxed text-mist/60">
            Événements physiques, virtuels et hybrides. Réservez votre place, recevez un billet
            numérique avec QR code.
          </p>
        </section>

        <section className="mx-auto max-w-[1240px] px-5 pb-16 sm:px-8">
          <div className="space-y-5">
            {upcoming.map((event) => (
              <Link
                key={event.id}
                to="/conferences/$eventId"
                params={{ eventId: event.id }}
                className="group grid gap-0 overflow-hidden rounded-3xl border border-white/10 bg-forest-900/40 transition-colors hover:border-gold/30 sm:grid-cols-[280px_1fr]"
              >
                <div className="relative h-44 sm:h-full">
                  <img src={event.poster_url} alt={event.title} className="h-full w-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent to-forest-900/60 sm:to-forest-900" />
                </div>
                <div className="flex flex-col justify-center gap-4 p-6 sm:p-8">
                  <div className="flex flex-wrap items-center gap-3 text-[11px]">
                    <span className="rounded-full bg-gold/15 px-3 py-1 font-semibold uppercase tracking-[0.14em] text-gold">
                      {event.type}
                    </span>
                    <span className="text-mist/45">{event.seats_taken}/{event.capacity} places</span>
                  </div>
                  <h2 className="font-display text-[clamp(1.3rem,2.6vw,1.9rem)] leading-snug text-ivory group-hover:text-gold">
                    {event.title}
                  </h2>
                  <p className="max-w-xl text-[13px] leading-relaxed text-mist/60">{event.description}</p>
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[12px] text-mist/55">
                    <span className="flex items-center gap-2"><CalendarDays className="h-4 w-4 text-gold/70" />{shortDate(event.date)} · {event.time}</span>
                    <span className="flex items-center gap-2"><MapPin className="h-4 w-4 text-gold/70" />{event.location}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-data text-[13px] font-semibold text-gold">
                      dès {fcfa(event.tiers?.[0]?.price_fcfa ?? 0)}
                    </span>
                    <span className="flex items-center gap-1.5 text-[12px] font-medium text-mist/60 transition-colors group-hover:text-ivory">
                      Réserver <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>

          {past.length > 0 && (
            <>
              <h2 className="mt-16 font-display text-2xl text-ivory">Événements passés</h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {past.map((event) => (
                  <Link
                    key={event.id}
                    to="/conferences/$eventId"
                    params={{ eventId: event.id }}
                    className="rounded-2xl border border-white/10 bg-forest-900/40 p-5 transition-colors hover:border-white/25"
                  >
                    <p className="text-[10.5px] uppercase tracking-[0.16em] text-mist/40">{shortDate(event.date)}</p>
                    <p className="mt-2 font-display text-[15px] leading-snug text-ivory">{event.title}</p>
                    <p className="mt-2 text-[11.5px] text-mist/45">{event.city}</p>
                  </Link>
                ))}
              </div>
            </>
          )}
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
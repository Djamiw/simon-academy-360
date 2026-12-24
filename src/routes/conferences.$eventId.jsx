import { useState } from "react";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { CalendarDays, Clock, MapPin, Users, Search, Loader2 } from "lucide-react";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import BookingFlow from "@/components/event/BookingFlow";
import TicketQR from "@/components/event/TicketQR";
import { getEventDetail, getReservationByCode } from "@/lib/publicQueries";
import { shortDate, fcfa } from "@/lib/format";
import { COACH_PORTRAIT } from "@/lib/sampleContent";

export const Route = createFileRoute("/conferences/$eventId")({
  loader: async ({ params }) => {
    const data = await getEventDetail({ data: { id: params.eventId } });
    if (!data) throw notFound();
    return data;
  },
  component: EventDetail,
});

function EventDetail() {
  const { event, tiers } = Route.useLoaderData();
  const speakers = event.speakers ?? [];
  const coachIsSpeaker = speakers.some((s) => /simon/i.test(s));
  const otherSpeakers = coachIsSpeaker ? speakers.filter((s) => !/simon/i.test(s)) : speakers;
  const lookup = useServerFn(getReservationByCode);
  const [code, setCode] = useState("");
  const [found, setFound] = useState(null);
  const [searching, setSearching] = useState(false);
  const [notFoundMsg, setNotFoundMsg] = useState("");

  const search = async () => {
    if (!code.trim()) return;
    setSearching(true);
    setNotFoundMsg("");
    setFound(null);
    try {
      const res = await lookup({ data: { code } });
      if (res) setFound(res);
      else setNotFoundMsg("Aucun billet ne correspond à ce code.");
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="bg-forest-900">
      <SiteHeader />
      <main className="pt-24">
        <section className="relative overflow-hidden">
          <img src={event.poster_url} alt="" className="absolute inset-0 h-full w-full object-cover opacity-25" />
          <div className="absolute inset-0 bg-gradient-to-r from-forest-950 via-forest-950/92 to-forest-950/50" />
          <div className="relative mx-auto max-w-[1240px] px-5 py-16 sm:px-8">
            <span className="rounded-full bg-gold/15 px-3 py-1 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-gold">
              {event.type}
            </span>
            <h1 className="mt-5 max-w-3xl font-display text-[clamp(2rem,4.8vw,3.4rem)] leading-[1.05] text-ivory">
              {event.title}
            </h1>
            <p className="mt-5 max-w-2xl text-[14.5px] leading-relaxed text-mist/70">{event.description}</p>
            <div className="mt-7 flex flex-wrap gap-x-7 gap-y-3 text-[12.5px] text-mist/60">
              <span className="flex items-center gap-2"><CalendarDays className="h-4 w-4 text-gold/70" />{shortDate(event.date)}</span>
              <span className="flex items-center gap-2"><Clock className="h-4 w-4 text-gold/70" />{event.time}</span>
              <span className="flex items-center gap-2"><MapPin className="h-4 w-4 text-gold/70" />{event.location}</span>
              <span className="flex items-center gap-2"><Users className="h-4 w-4 text-gold/70" />{event.capacity - event.seats_taken} places restantes</span>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-[1240px] px-5 py-14 sm:px-8">
          <div className="grid gap-10 lg:grid-cols-[1.15fr_1fr]">
            <div>
              <h2 className="font-display text-2xl text-ivory">Programme de la journée</h2>
              <div className="mt-5 space-y-3">
                {(event.program ?? []).map((step, i) => (
                  <div key={step} className="flex gap-4 rounded-xl border border-white/10 bg-forest-900/40 p-4">
                    <span className="font-data text-[11px] text-gold/70">0{i + 1}</span>
                    <p className="text-[13px] leading-relaxed text-mist/75">{step}</p>
                  </div>
                ))}
              </div>

              <h2 className="mt-10 font-display text-2xl text-ivory">Intervenants</h2>
              {coachIsSpeaker && (
                <div className="mt-4 flex items-center gap-4 rounded-2xl border border-white/10 bg-forest-900/40 p-4">
                  <img
                    src={COACH_PORTRAIT}
                    alt="Simon Ouédraogo"
                    className="h-16 w-16 shrink-0 rounded-2xl object-cover object-top ring-1 ring-gold/30"
                  />
                  <div>
                    <p className="font-display text-lg leading-tight text-ivory">Simon Ouédraogo</p>
                    <p className="mt-1 text-[11.5px] leading-relaxed text-mist/55">
                      Coach-formateur, fondateur de Simon Academy 360°
                    </p>
                  </div>
                </div>
              )}
              {otherSpeakers.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-3">
                  {otherSpeakers.map((s) => (
                    <span key={s} className="rounded-full border border-white/15 px-4 py-2 text-[12px] text-mist/70">
                      {s}
                    </span>
                  ))}
                </div>
              )}

              <div className="mt-10 rounded-2xl border border-white/10 bg-forest-900/40 p-5">
                <h3 className="flex items-center gap-2 font-display text-lg text-ivory">
                  <Search className="h-4 w-4 text-gold" /> J'ai déjà un billet
                </h3>
                <p className="mt-1.5 text-[12px] text-mist/50">Saisissez le code reçu lors de la réservation.</p>
                <div className="mt-3 flex gap-2">
                  <input
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    placeholder="TKT-XXXX-XXXX"
                    className="flex-1 rounded-xl border border-white/15 bg-forest-950/60 px-3.5 py-2.5 font-mono text-[12.5px] uppercase text-ivory placeholder:text-mist/30 focus:border-gold/50 focus:outline-none"
                  />
                  <button
                    onClick={search}
                    disabled={searching}
                    className="rounded-xl bg-gold px-4 text-[12.5px] font-semibold text-forest-950 disabled:opacity-50"
                  >
                    {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : "Vérifier"}
                  </button>
                </div>
                {notFoundMsg && <p className="mt-3 text-[12px] text-red-300">{notFoundMsg}</p>}
                {found && (
                  <div className="mt-4 flex flex-col items-center gap-4 rounded-xl border border-gold/25 bg-gold/[0.06] p-4 sm:flex-row">
                    <TicketQR value={found.qr_token || found.code} code={found.code} size={110} />
                    <div className="text-[12px] text-mist/70">
                      <p className="font-semibold text-ivory">{found.participant_name}</p>
                      <p className="mt-1">{found.event_title}</p>
                      <p className="mt-1">{found.tier_name} × {found.quantity} · {fcfa(found.amount_fcfa)}</p>
                      <p className="mt-1 uppercase tracking-[0.12em] text-gold/70">{found.status}</p>
                      {found.entries_used > 0 && (
                        <p className="mt-1">{found.entries_used}/{found.quantity} entrée(s) déjà validée(s)</p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="lg:sticky lg:top-24 lg:self-start">
              <BookingFlow event={event} tiers={tiers} />
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
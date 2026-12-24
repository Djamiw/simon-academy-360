import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { CalendarDays, MapPin, ArrowRight } from "lucide-react";
import Reveal from "@/components/site/Reveal";
import { Image } from "@/components/ui/image";
import { useAcademyTheme } from "@/components/academy/AcademyThemeContext";

function useCountdown(iso) {
  const [left, setLeft] = useState(null);
  useEffect(() => {
    const tick = () => {
      const diff = new Date(iso).getTime() - Date.now();
      setLeft(Math.max(0, diff));
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [iso]);
  if (left === null) return null;
  return {
    jours: Math.floor(left / 86400000),
    heures: Math.floor((left % 86400000) / 3600000),
    minutes: Math.floor((left % 3600000) / 60000),
    secondes: Math.floor((left % 60000) / 1000),
  };
}

export default function NextEvent({ event, eyebrow = "Prochaine conférence" }) {
  const { isDefault } = useAcademyTheme();
  const cd = useCountdown(event.date);
  const remaining =
    Number.isFinite(event.capacity) && Number.isFinite(event.seats_taken) ? event.capacity - event.seats_taken : null;

  return (
    <Reveal>
      <div className="relative overflow-hidden rounded-3xl border border-academy-fg/10 bg-academy-surface">
        {event.poster_url && (
          <Image
            src={event.poster_url}
            alt={event.title}
            className="absolute inset-0 h-full w-full object-cover object-center opacity-45"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-academy-deep via-academy-deep/92 to-academy-bg/40" />
        <div className="relative grid gap-10 p-7 sm:p-12 lg:grid-cols-[1.3fr_1fr] lg:items-center">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.32em] text-academy-accent/85">
              {eyebrow}
            </p>
            <h3 className="mt-4 max-w-lg text-balance font-display text-[clamp(1.8rem,4vw,2.9rem)] leading-[1.08] text-academy-fg">
              {event.title}
            </h3>
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] text-academy-muted/75">
              <span className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-academy-accent/80" />
                {new Date(event.date).toLocaleDateString("fr-FR", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                  timeZone: "UTC",
                })}
                {event.time ? ` · ${event.time}` : ""}
              </span>
              {(event.location || event.city) && (
                <span className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-academy-accent/80" />
                  {event.location || event.city}
                </span>
              )}
            </div>
            {isDefault && (
              <Link
                to="/conferences/$eventId"
                params={{ eventId: event.id }}
                className="group mt-8 inline-flex items-center gap-2.5 rounded-full bg-academy-accent px-6 py-3.5 text-sm font-semibold text-academy-deep transition-all hover:bg-academy-accentSoft"
              >
                Réserver ma place
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
            )}
          </div>

          <div>
            <div className="grid grid-cols-4 gap-2 sm:gap-3">
              {["jours", "heures", "minutes", "secondes"].map((unit) => (
                <div
                  key={unit}
                  className="rounded-2xl border border-academy-fg/10 bg-academy-deep/50 py-4 text-center backdrop-blur"
                >
                  <p className="font-data text-xl font-semibold text-academy-accent sm:text-2xl">
                    {cd ? String(cd[unit]).padStart(2, "0") : "—"}
                  </p>
                  <p className="mt-1 text-[9.5px] uppercase tracking-[0.14em] text-academy-muted/55">{unit}</p>
                </div>
              ))}
            </div>
            {remaining !== null && (
              <p className="mt-4 text-center text-[11.5px] text-academy-muted/55">
                {remaining} places restantes sur {event.capacity}
              </p>
            )}
          </div>
        </div>
      </div>
    </Reveal>
  );
}
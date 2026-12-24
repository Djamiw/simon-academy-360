import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { CalendarDays, MapPin, Phone, Mail, Clock } from "lucide-react";
import { getAcademyShowcase } from "@/lib/publicQueries";
import { fcfa } from "@/lib/format";
import { Image } from "@/components/ui/image";

export const Route = createFileRoute("/a/$slug")({
  loader: async ({ params }) => {
    const data = await getAcademyShowcase({ data: { slug: params.slug } });
    if (!data) throw notFound();
    return data;
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: loaderData?.academy?.name ?? "Académie" },
      { name: "description", content: loaderData?.academy?.description ?? "" },
    ],
  }),
  component: AcademyShowcase,
});

function AcademyShowcase() {
  const { academy, courses, events } = Route.useLoaderData();
  const isDefault = academy.slug === "simon-academy";

  return (
    <div
      className="min-h-screen bg-[var(--bg)] text-[var(--fg)]"
      style={{
        "--bg": academy.background_color || "#091612",
        "--fg": academy.text_color || "#FAF6EB",
        "--surface": academy.secondary_color || "#122A24",
        "--accent": academy.primary_color || "#F1C67F",
      }}
    >
      <header className="mx-auto flex max-w-[1120px] items-center justify-between px-5 py-6 sm:px-8">
        <div className="flex items-center gap-3">
          {academy.logo_url ? (
            <img src={academy.logo_url} alt={academy.name} className="h-9 w-9 rounded-lg object-cover" />
          ) : (
            <span
              className="flex h-9 w-9 items-center justify-center rounded-lg text-sm font-bold"
              style={{ background: "var(--accent)", color: "var(--bg)" }}
            >
              {academy.name.slice(0, 1)}
            </span>
          )}
          <span className="font-display text-lg">{academy.name}</span>
        </div>
        {isDefault && (
          <Link to="/" className="text-[12.5px] text-[var(--fg)]/70 hover:text-[var(--fg)]">
            Accueil
          </Link>
        )}
      </header>

      <main className="mx-auto max-w-[1120px] px-5 pb-20 sm:px-8">
        <section className="relative overflow-hidden rounded-3xl border border-[var(--fg)]/10">
          {academy.cover_image_url && (
            <Image
              src={academy.cover_image_url}
              alt=""
              className="absolute inset-0 h-full w-full"
              fittingType="fill"
            />
          )}
          <div
            className="absolute inset-0"
            style={{
              background: academy.cover_image_url
                ? "linear-gradient(90deg, var(--bg) 15%, rgba(0,0,0,0.55) 100%)"
                : "var(--surface)",
            }}
          />
          <div className="relative px-6 py-12 sm:px-12 sm:py-16">
            <p className="text-[11px] font-semibold uppercase tracking-[0.3em]" style={{ color: "var(--accent)" }}>
              {academy.tagline || "Académie"}
            </p>
            <h1 className="mt-4 max-w-2xl font-display text-[clamp(2rem,5vw,3.2rem)] leading-[1.06]">
              {academy.name}
            </h1>
            {academy.description && (
              <p className="mt-4 max-w-xl text-[14.5px] leading-relaxed opacity-75">{academy.description}</p>
            )}
            {academy.coach_name && (
              <div className="mt-8 flex items-center gap-4">
                {academy.coach_photo_url && (
                  <Image
                    src={academy.coach_photo_url}
                    alt={academy.coach_name}
                    className="h-14 w-14 rounded-full"
                    fittingType="fill"
                  />
                )}
                <div>
                  <p className="font-display text-[15px]">{academy.coach_name}</p>
                  {academy.coach_biography && (
                    <p className="mt-0.5 max-w-md text-[12px] leading-relaxed opacity-60">
                      {academy.coach_biography}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </section>

        {courses.length > 0 && (
          <section className="mt-14">
            <h2 className="font-display text-2xl">Formations</h2>
            <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {courses.map((c) => {
                const card = (
                  <div className="flex h-full flex-col rounded-2xl border border-[var(--fg)]/10 bg-[var(--surface)] p-5">
                    <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em]" style={{ color: "var(--accent)" }}>
                      {c.category || "Formation"}
                    </p>
                    <p className="mt-2 font-display text-[17px] leading-snug">{c.title}</p>
                    <p className="mt-2 line-clamp-3 flex-1 text-[12.5px] leading-relaxed opacity-65">{c.description}</p>
                    <div className="mt-4 flex items-center justify-between border-t border-[var(--fg)]/10 pt-3 text-[12px]">
                      <span className="flex items-center gap-1.5 opacity-60">
                        <Clock className="h-3.5 w-3.5" /> {c.duration_hours ?? "?"} h
                      </span>
                      <span className="font-semibold" style={{ color: "var(--accent)" }}>
                        {c.is_free ? "Accès libre" : fcfa(c.price_fcfa)}
                      </span>
                    </div>
                  </div>
                );
                return isDefault ? (
                  <Link key={c.id} to="/formations/$courseId" params={{ courseId: c.slug }} className="block">
                    {card}
                  </Link>
                ) : (
                  <div key={c.id}>{card}</div>
                );
              })}
            </div>
          </section>
        )}

        {events.length > 0 && (
          <section className="mt-14">
            <h2 className="font-display text-2xl">Prochains rendez-vous</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {events.map((e) => {
                const card = (
                  <div className="rounded-2xl border border-[var(--fg)]/10 bg-[var(--surface)] p-5">
                    <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em]" style={{ color: "var(--accent)" }}>
                      <CalendarDays className="h-3.5 w-3.5" />
                      {new Date(e.date).toLocaleDateString("fr-FR", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                        timeZone: "UTC",
                      })}
                    </p>
                    <p className="mt-2 font-display text-[16px] leading-snug">{e.title}</p>
                    <p className="mt-2 flex items-center gap-1.5 text-[12px] opacity-60">
                      <MapPin className="h-3.5 w-3.5" /> {e.location || e.city || "Lieu à préciser"}
                    </p>
                  </div>
                );
                return isDefault ? (
                  <Link key={e.id} to="/conferences/$eventId" params={{ eventId: e.id }} className="block">
                    {card}
                  </Link>
                ) : (
                  <div key={e.id}>{card}</div>
                );
              })}
            </div>
          </section>
        )}

        <section className="mt-14 rounded-2xl border border-[var(--fg)]/10 p-6">
          <h2 className="font-display text-lg">Contact</h2>
          <div className="mt-4 flex flex-wrap gap-x-8 gap-y-3 text-[12.5px] opacity-70">
            {academy.contact_phone && (
              <span className="flex items-center gap-2">
                <Phone className="h-4 w-4" /> {academy.contact_phone}
              </span>
            )}
            {academy.contact_email && (
              <span className="flex items-center gap-2">
                <Mail className="h-4 w-4" /> {academy.contact_email}
              </span>
            )}
            {(academy.city || academy.country) && (
              <span className="flex items-center gap-2">
                <MapPin className="h-4 w-4" /> {[academy.city, academy.country].filter(Boolean).join(", ")}
              </span>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
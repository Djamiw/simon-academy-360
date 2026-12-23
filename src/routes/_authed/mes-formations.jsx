import { createFileRoute, Link } from "@tanstack/react-router";
import { Award, Play, ArrowRight, BookOpen } from "lucide-react";
import { getStudentSpace } from "@/lib/studentSpace";
import { shortDate } from "@/lib/format";
import { Image } from "@/components/ui/image";

export const Route = createFileRoute("/_authed/mes-formations")({
  loader: async () => getStudentSpace(),
  component: MyCourses,
  head: () => ({ meta: [{ title: "Mes formations — Simon Academy 360°" }] }),
});

function MyCourses() {
  const { enrollments, certificates } = Route.useLoaderData();
  const ongoing = enrollments.filter((e) => e.status !== "terminé");
  const done = enrollments.filter((e) => e.status === "terminé");

  return (
    <div className="mx-auto max-w-[1100px] px-4 pt-8 sm:px-8 sm:pt-10">
      <h1 className="font-display text-[clamp(1.7rem,3.6vw,2.4rem)] text-ivory">Mes formations</h1>
      <p className="mt-2 text-[13.5px] text-mist/55">
        {ongoing.length} formation(s) en cours · {done.length} terminée(s)
      </p>

      {enrollments.length === 0 ? (
        <div className="mt-10 rounded-3xl border border-dashed border-white/15 p-14 text-center">
          <BookOpen className="mx-auto h-6 w-6 text-gold/60" />
          <p className="mt-4 font-display text-lg text-ivory">Aucune formation pour l'instant</p>
          <Link to="/formations" className="mt-5 inline-block rounded-full bg-gold px-6 py-3 text-[13px] font-semibold text-forest-950">
            Explorer le catalogue
          </Link>
        </div>
      ) : (
        <div className="mt-7 grid gap-4 sm:grid-cols-2">
          {enrollments.map((e) => (
            <Link
              key={e.id}
              to="/apprentissage/$courseId"
              params={{ courseId: e.course_id }}
              className="group overflow-hidden rounded-2xl border border-white/10 bg-forest-900/50 transition-colors hover:border-gold/30"
            >
              <div className="relative h-32">
                <Image src={e.cover_url} alt={e.course_title} className="h-full w-full" />
                <div className="absolute inset-0 bg-gradient-to-t from-forest-900 to-transparent" />
                <span className="absolute right-3 top-3 rounded-full bg-forest-950/70 px-2.5 py-1 text-[10px] uppercase tracking-wider text-gold backdrop-blur">
                  {e.status}
                </span>
              </div>
              <div className="p-4">
                <p className="font-display text-[15px] leading-snug text-ivory">{e.course_title}</p>
                <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full rounded-full bg-gold" style={{ width: `${e.progress_percent ?? 0}%` }} />
                </div>
                <div className="mt-2 flex items-center justify-between text-[11px] text-mist/45">
                  <span>{e.progress_percent ?? 0} % complété</span>
                  <span className="flex items-center gap-1 text-gold opacity-0 transition-opacity group-hover:opacity-100">
                    Reprendre <Play className="h-3 w-3" />
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      <h2 className="mt-12 font-display text-xl text-ivory">Mes certificats</h2>
      {certificates.length === 0 ? (
        <p className="mt-3 text-[13px] text-mist/45">
          Terminez une formation à 100 % pour recevoir votre certificat.
        </p>
      ) : (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {certificates.map((c) => (
            <div key={c.id} className="rounded-2xl border border-gold/25 bg-gold/[0.06] p-5">
              <Award className="h-5 w-5 text-gold" />
              <p className="mt-3 font-display text-[14.5px] text-ivory">{c.course_title}</p>
              <p className="mt-1 text-[11px] text-mist/45">Délivré le {shortDate(c.issued_date)} · {c.code}</p>
            </div>
          ))}
        </div>
      )}

      <Link to="/formations" className="mt-10 inline-flex items-center gap-2 text-[12.5px] font-semibold text-gold">
        Découvrir d'autres formations <ArrowRight className="h-4 w-4" />
      </Link>
    </div>
  );
}
import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Clapperboard, Clock, Lock, Loader2, Play, X } from "lucide-react";
import { getBonusVideoUrl, getStudentBonusVideos } from "@/lib/bonusVideos";
import BonusVideoPlayer from "@/components/student/BonusVideoPlayer";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/videos")({
  loader: async () => getStudentBonusVideos(),
  component: BonusVideos,
  head: () => ({ meta: [{ title: "Vidéos bonus — Simon Academy 360°" }] }),
});

function BonusVideos() {
  const { hasAccess, videos, paidCourses } = Route.useLoaderData();
  const openUrl = useServerFn(getBonusVideoUrl);
  const [active, setActive] = useState(null);
  const [url, setUrl] = useState("");
  const [loadingId, setLoadingId] = useState("");
  const [error, setError] = useState("");

  const watch = async (video) => {
    setError("");
    setLoadingId(video.id);
    try {
      const res = await openUrl({ data: { id: video.id } });
      if (!res?.url) throw new Error("Vidéo indisponible");
      setUrl(res.url);
      setActive(video);
    } catch (e) {
      setError(e?.message ?? "Lecture impossible");
    } finally {
      setLoadingId("");
    }
  };

  if (!hasAccess) {
    return (
      <div className="mx-auto max-w-2xl px-5 py-20 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-gold/30 text-gold">
          <Lock className="h-5 w-5" />
        </span>
        <h1 className="mt-5 font-display text-2xl text-ivory">Vidéos bonus</h1>
        <p className="mt-2 text-[13px] leading-relaxed text-mist/55">
          Cet espace de vidéos est réservé aux étudiants inscrits à une formation payante.
          Inscrivez-vous à une formation pour débloquer les vidéos bonus de l'académie.
        </p>
        <Link
          to="/formations"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-gold px-6 py-3 text-[13px] font-semibold text-forest-950"
        >
          Découvrir les formations
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1100px] px-4 pt-8 sm:px-8 sm:pt-10">
      <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.28em] text-gold/80">
        <Clapperboard className="h-3.5 w-3.5" /> Vidéos bonus
      </p>
      <h1 className="mt-3 font-display text-[clamp(1.7rem,3.6vw,2.4rem)] text-ivory">
        Vos vidéos <span className="italic text-gold">bonus</span>
      </h1>
      <p className="mt-2 max-w-xl text-[13.5px] leading-relaxed text-mist/55">
        Réservées aux étudiants inscrits à une formation payante.
        {paidCourses.length > 0 ? ` Incluses avec : ${paidCourses.join(", ")}.` : ""}
      </p>

      {error && <p className="mt-4 text-[12px] text-red-300">{error}</p>}

      {active && url && (
        <div className="mt-6 rounded-2xl border border-gold/25 bg-gold/[0.04] p-4">
          <div className="mb-3 flex items-start justify-between gap-3">
            <div>
              <p className="font-display text-lg text-ivory">{active.title}</p>
              {active.description && (
                <p className="mt-1 text-[12px] leading-relaxed text-mist/55">{active.description}</p>
              )}
            </div>
            <button
              onClick={() => {
                setActive(null);
                setUrl("");
              }}
              className="rounded-full p-1.5 text-mist/50 hover:text-ivory"
              aria-label="Fermer le lecteur"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <BonusVideoPlayer title={active.title} url={url} />
        </div>
      )}

      {videos.length === 0 ? (
        <div className="mt-8 rounded-3xl border border-dashed border-white/15 p-12 text-center">
          <Clapperboard className="mx-auto h-6 w-6 text-gold/60" />
          <p className="mt-4 font-display text-lg text-ivory">Aucune vidéo bonus pour le moment</p>
          <p className="mx-auto mt-2 max-w-md text-[12.5px] leading-relaxed text-mist/50">
            Le coach publiera ici les vidéos réservées aux étudiants des formations payantes.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {videos.map((v) => {
            const isActive = active?.id === v.id;
            return (
              <button
                key={v.id}
                onClick={() => watch(v)}
                disabled={loadingId === v.id}
                className={cn(
                  "group rounded-2xl border p-4 text-left transition-colors disabled:opacity-60",
                  isActive
                    ? "border-gold/50 bg-gold/[0.08]"
                    : "border-white/10 bg-forest-900/50 hover:border-gold/35"
                )}
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold/10 text-gold">
                  {loadingId === v.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Play className="h-4 w-4 fill-current" />
                  )}
                </span>
                <p className="mt-3 font-display text-[15px] leading-snug text-ivory">{v.title}</p>
                {v.description && (
                  <p className="mt-1 line-clamp-2 text-[11.5px] leading-relaxed text-mist/50">
                    {v.description}
                  </p>
                )}
                {v.duration_min > 0 && (
                  <p className="mt-2 flex items-center gap-1.5 text-[10.5px] text-mist/40">
                    <Clock className="h-3 w-3" /> {v.duration_min} min
                  </p>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
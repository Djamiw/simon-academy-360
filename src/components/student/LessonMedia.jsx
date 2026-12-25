import { FileText, Play, Radio, ExternalLink, Presentation } from "lucide-react";
import { Image } from "@/components/ui/image";
import { LESSON_TYPE_META } from "@/components/studio/lessonTypes";
import { shortDate } from "@/lib/format";

const youtubeId = (url = "") => {
  const m = String(url).match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([A-Za-z0-9_-]{6,})/);
  return m?.[1] ?? "";
};
const vimeoId = (url = "") => String(url).match(/vimeo\.com\/(?:video\/)?(\d+)/)?.[1] ?? "";

// Lecteurs multimédias réels de l'espace étudiant (aucun minuteur simulé).
export default function LessonMedia({ lesson, media = {} }) {
  const type = lesson.lesson_type ?? "texte";
  const meta = LESSON_TYPE_META[type] ?? LESSON_TYPE_META.texte;
  const videoSrc = media.video_url || lesson.video_url || "";
  const audioSrc = media.audio_url || lesson.audio_url || "";
  const fileSrc = media.file_url || lesson.file_url || "";
  const slideSrc = media.slide_url || lesson.slide_url || "";
  const embed = lesson.embed_url || "";

  if (type === "video" && videoSrc) {
    return (
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-forest-950">
        <video src={videoSrc} controls playsInline preload="metadata" className="aspect-video w-full" />
      </div>
    );
  }

  if ((type === "youtube" || type === "vimeo") && embed) {
    const src =
      type === "youtube"
        ? `https://www.youtube.com/embed/${youtubeId(embed)}`
        : `https://player.vimeo.com/video/${vimeoId(embed)}`;
    if (src.endsWith("/")) {
      return <FileCard icon={meta.icon} label="Lien vidéo invalide" hint="Le lien YouTube/Vimeo n'a pas pu être reconnu." />;
    }
    return (
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-forest-950">
        <iframe
          src={src}
          title={lesson.title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          loading="lazy"
          className="aspect-video w-full"
        />
      </div>
    );
  }

  if ((type === "audio" || type === "podcast") && audioSrc) {
    return (
      <div className="rounded-2xl border border-white/10 bg-forest-950 p-5">
        <p className="mb-3 flex items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-gold/70">
          <meta.icon className="h-3.5 w-3.5" /> {meta.label}
        </p>
        <audio src={audioSrc} controls preload="metadata" className="w-full" />
      </div>
    );
  }

  if (type === "image" && lesson.image_url) {
    return (
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-forest-950">
        <Image src={lesson.image_url} alt={lesson.title} className="max-h-[460px] w-full" fittingType="fit" />
      </div>
    );
  }

  if ((type === "pdf" || type === "ressource") && fileSrc) {
    return (
      <FileCard
        icon={FileText}
        label={meta.label}
        hint="Document protégé — lien signé temporaire."
        href={fileSrc}
        action="Ouvrir le document"
      />
    );
  }

  if (type === "presentation" && slideSrc) {
    return (
      <FileCard
        icon={Presentation}
        label="Présentation"
        hint="Support protégé — lien signé temporaire."
        href={slideSrc}
        action="Ouvrir la présentation"
      />
    );
  }

  if (type === "live") {
    return (
      <FileCard
        icon={Radio}
        label="Session en direct"
        hint={lesson.live_at ? `Prévue le ${shortDate(lesson.live_at)}` : "Date à préciser"}
      />
    );
  }

  return (
    <div className="flex aspect-video flex-col items-center justify-center rounded-2xl border border-white/10 bg-forest-950 px-6 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-gold/90 text-forest-950">
        <meta.icon className="h-5 w-5" />
      </span>
      <p className="mt-4 font-display text-lg text-ivory">{lesson.title}</p>
      <p className="mt-1.5 text-[11.5px] text-mist/45">
        {meta.label}
        {lesson.duration_min ? ` · ${lesson.duration_min} min` : ""}
      </p>
      {type === "video" && (
        <p className="mt-3 max-w-sm text-[11px] text-mist/35">
          Aucune vidéo n'est associée à cette leçon pour l'instant.
        </p>
      )}
    </div>
  );
}

function FileCard({ icon: Icon = Play, label, hint, href, action }) {
  return (
    <div className="flex aspect-video flex-col items-center justify-center rounded-2xl border border-white/10 bg-forest-950 px-6 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-gold/15 text-gold">
        <Icon className="h-5 w-5" />
      </span>
      <p className="mt-3 font-display text-lg text-ivory">{label}</p>
      {hint && <p className="mt-1 text-[11.5px] text-mist/45">{hint}</p>}
      {href && (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-gold px-4 py-2 text-[12px] font-semibold text-forest-950"
        >
          {action} <ExternalLink className="h-3.5 w-3.5" />
        </a>
      )}
    </div>
  );
}
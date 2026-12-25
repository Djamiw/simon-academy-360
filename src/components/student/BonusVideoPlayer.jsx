// Lecteur d'une vidéo bonus : YouTube / Vimeo en intégration, sinon lecteur natif.
const hostOf = (url) => {
  try {
    return new URL(url).hostname;
  } catch {
    return "";
  }
};

export default function BonusVideoPlayer({ title, url }) {
  const host = hostOf(url);
  if (/(^|\.)youtube\.com$|(^|\.)youtu\.be$/.test(host)) {
    const id =
      String(url).match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([A-Za-z0-9_-]{6,})/)?.[1] ?? "";
    if (id) {
      return (
        <div className="overflow-hidden rounded-2xl border border-white/10 bg-forest-950">
          <iframe
            src={`https://www.youtube.com/embed/${id}`}
            title={title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="aspect-video w-full"
          />
        </div>
      );
    }
  }
  if (/(^|\.)vimeo\.com$/.test(host)) {
    const id = String(url).match(/vimeo\.com\/(?:video\/)?(\d+)/)?.[1] ?? "";
    if (id) {
      return (
        <div className="overflow-hidden rounded-2xl border border-white/10 bg-forest-950">
          <iframe
            src={`https://player.vimeo.com/video/${id}`}
            title={title}
            allow="autoplay; fullscreen; picture-in-picture"
            allowFullScreen
            className="aspect-video w-full"
          />
        </div>
      );
    }
  }
  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-forest-950">
      <video src={url} controls playsInline preload="metadata" className="aspect-video w-full" />
    </div>
  );
}
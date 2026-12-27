import { useEffect, useRef } from "react";

// Lecteur audio / vidéo du Studio : permet d'écouter un passage à partir d'un repère.
export default function MediaPlayer({ kind, url, seek, onError, className }) {
  const ref = useRef(null);

  useEffect(() => {
    if (!seek || !ref.current) return;
    const el = ref.current;
    try {
      el.currentTime = Math.max(0, Number(seek.sec) || 0);
      el.play?.()?.catch?.(() => {});
    } catch {
      /* le lecteur ne prend pas encore en charge la position */
    }
  }, [seek]);

  if (!url) return null;

  if (kind === "video") {
    return (
      <video
        ref={ref}
        src={url}
        controls
        playsInline
        preload="metadata"
        onError={onError}
        className={className || "max-h-[260px] w-full rounded-xl border border-white/10 bg-black"}
      />
    );
  }
  return <audio ref={ref} src={url} controls preload="metadata" onError={onError} className="w-full" />;
}
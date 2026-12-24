import { useEffect, useRef, useState } from "react";
import { Camera, CameraOff, Loader2 } from "lucide-react";

// Reads a QR code with the device camera when the browser supports the
// BarcodeDetector API. Otherwise tells the user to type the code manually.
export default function CameraScanner({ onDetected, onClose }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [state, setState] = useState("starting"); // starting | running | unsupported | denied

  useEffect(() => {
    let active = true;
    let timer = null;

    const start = async () => {
      if (typeof window === "undefined" || !("BarcodeDetector" in window) || !navigator.mediaDevices?.getUserMedia) {
        setState("unsupported");
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
        });
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setState("running");
        const detector = new window.BarcodeDetector({ formats: ["qr_code"] });
        const tick = async () => {
          if (!active || !videoRef.current) return;
          try {
            const codes = await detector.detect(videoRef.current);
            const value = codes?.[0]?.rawValue;
            if (value) {
              active = false;
              onDetected(String(value).trim().toUpperCase());
              return;
            }
          } catch {
            /* image pas encore prête */
          }
          timer = setTimeout(tick, 350);
        };
        timer = setTimeout(tick, 350);
      } catch {
        setState("denied");
      }
    };

    start();
    return () => {
      active = false;
      if (timer) clearTimeout(timer);
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-forest-950/90 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-3xl border border-white/15 bg-forest-900 p-5">
        <div className="flex items-center justify-between">
          <p className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.16em] text-gold/80">
            <Camera className="h-4 w-4" /> Scanner le QR code
          </p>
          <button onClick={onClose} className="text-[12px] text-mist/50 hover:text-ivory">
            Fermer
          </button>
        </div>

        <div className="mt-4 overflow-hidden rounded-2xl border border-white/10 bg-forest-950">
          <video ref={videoRef} muted playsInline className="aspect-square w-full object-cover" />
        </div>

        {state === "starting" && (
          <p className="mt-3 flex items-center gap-2 text-[12px] text-mist/55">
            <Loader2 className="h-3.5 w-3.5 animate-spin" /> Ouverture de la caméra…
          </p>
        )}
        {state === "running" && (
          <p className="mt-3 text-[12px] text-mist/55">Placez le QR code du billet dans le cadre.</p>
        )}
        {state === "unsupported" && (
          <p className="mt-3 flex items-start gap-2 text-[12px] leading-relaxed text-mist/60">
            <CameraOff className="mt-0.5 h-4 w-4 shrink-0 text-gold/70" />
            La lecture par caméra n'est pas disponible sur ce navigateur. Saisissez le code affiché
            sous le QR code.
          </p>
        )}
        {state === "denied" && (
          <p className="mt-3 flex items-start gap-2 text-[12px] leading-relaxed text-mist/60">
            <CameraOff className="mt-0.5 h-4 w-4 shrink-0 text-gold/70" />
            Accès à la caméra refusé. Autorisez la caméra ou saisissez le code manuellement.
          </p>
        )}
      </div>
    </div>
  );
}
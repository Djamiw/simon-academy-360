import { useMemo } from "react";
import { encodeQR } from "@/lib/qrcode";

// Renders a real, scannable QR code. `value` is the opaque token stored on the
// reservation (never personal or financial data); `code` is only the human-readable
// reference printed under the code.
export default function TicketQR({ value, code = "", size = 148 }) {
  const qr = useMemo(() => {
    try {
      return encodeQR(value || code || "SA360");
    } catch {
      return null;
    }
  }, [value, code]);

  if (!qr) {
    return (
      <p className="rounded-lg border border-white/15 p-3 text-center text-[11px] text-mist/50">
        QR indisponible
      </p>
    );
  }

  const { size: n, modules } = qr;
  const rects = [];
  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      if (modules[r][c]) rects.push(`${c},${r}`);
    }
  }
  const d = rects.map((p) => `M${p.split(",")[0]},${p.split(",")[1]}h1v1h-1z`).join("");

  return (
    <div className="inline-flex flex-col items-center gap-2">
      <div className="rounded-lg bg-ivory p-2" style={{ width: size, height: size }} role="img" aria-label={`QR code du billet ${code}`}>
        <svg viewBox={`0 0 ${n} ${n}`} width="100%" height="100%" shapeRendering="crispEdges">
          <rect width={n} height={n} fill="#FAF6EB" />
          <path d={d} fill="#091612" />
        </svg>
      </div>
      {code && <p className="font-mono text-[10px] tracking-[0.14em] text-mist/60">{code}</p>}
    </div>
  );
}
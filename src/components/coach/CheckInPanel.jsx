import { useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { AlertTriangle, Camera, CheckCircle2, Clock, Loader2, ScanLine, Ticket, XCircle } from "lucide-react";
import StatCard from "@/components/app/StatCard";
import CameraScanner from "@/components/coach/CameraScanner";
import { checkInReservation } from "@/lib/coachSpace";
import { shortDate } from "@/lib/format";

const RESULT_STYLES = {
  validé: { box: "border-emerald-500/30 bg-emerald-500/10 text-emerald-200", icon: CheckCircle2, title: "Entrée validée" },
  "déjà utilisé": { box: "border-amber-500/30 bg-amber-500/10 text-amber-200", icon: AlertTriangle, title: "Billet déjà utilisé" },
  annulé: { box: "border-red-500/30 bg-red-500/10 text-red-200", icon: XCircle, title: "Billet annulé" },
  introuvable: { box: "border-red-500/30 bg-red-500/10 text-red-200", icon: XCircle, title: "Billet inconnu" },
  "mauvais événement": { box: "border-amber-500/30 bg-amber-500/10 text-amber-200", icon: AlertTriangle, title: "Billet d'un autre événement" },
};

const timeLabel = (iso) =>
  iso
    ? new Date(iso).toLocaleString("fr-FR", {
        day: "2-digit",
        month: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "UTC",
      })
    : "—";

export default function CheckInPanel({ events, stats, recent }) {
  const router = useRouter();
  const checkIn = useServerFn(checkInReservation);
  const [eventId, setEventId] = useState(events[0]?.id ?? "");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState(null);

  const verify = async (rawCode) => {
    const value = String(rawCode ?? code).trim().toUpperCase();
    if (!value || loading) return;
    setLoading(true);
    setResult(null);
    try {
      const res = await checkIn({ data: { code: value, eventId: eventId || undefined } });
      setResult(res);
      if (res.result === "validé") setCode("");
      router.invalidate();
    } catch (e) {
      setResult({ result: "introuvable", error: e?.message });
    } finally {
      setLoading(false);
    }
  };

  const style = result ? RESULT_STYLES[result.result] ?? RESULT_STYLES.introuvable : null;
  const Icon = style?.icon;
  const r = result?.reservation;

  return (
    <div className="mx-auto max-w-[1100px] px-4 pt-8 sm:px-8 sm:pt-10">
      <p className="text-[10.5px] font-semibold uppercase tracking-[0.28em] text-gold/70">Billetterie</p>
      <h1 className="mt-2 font-display text-[clamp(1.7rem,3.6vw,2.4rem)] text-ivory">Contrôle des billets</h1>
      <p className="mt-2 max-w-2xl text-[13.5px] leading-relaxed text-mist/55">
        Scannez le QR code ou saisissez le code du billet. La vérification est effectuée côté serveur :
        un même billet ne peut pas être validé deux fois.
      </p>

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Entrées validées aujourd'hui" value={stats.entries_today} icon={CheckCircle2} tone="gold" />
        <StatCard label="Entrées validées (total)" value={stats.entries_total} icon={Ticket} />
        <StatCard label="Billets contrôlés" value={stats.tickets_used} icon={ScanLine} />
        <StatCard label="Places vendues" value={stats.tickets_sold} icon={Clock} />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-[1.1fr_1fr]">
        <div className="rounded-2xl border border-white/10 bg-forest-900/50 p-5">
          <label className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-mist/45">
            Événement contrôlé
          </label>
          <select
            value={eventId}
            onChange={(e) => {
              setEventId(e.target.value);
              setResult(null);
            }}
            className="mt-2 w-full rounded-xl border border-white/15 bg-forest-950/60 px-3.5 py-2.5 text-[12.5px] text-ivory focus:border-gold/50 focus:outline-none"
          >
            <option value="">Tous les événements</option>
            {events.map((e) => (
              <option key={e.id} value={e.id}>
                {e.title} — {shortDate(e.date)}
              </option>
            ))}
          </select>

          <div className="mt-5 flex gap-2">
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              onKeyDown={(e) => e.key === "Enter" && verify()}
              placeholder="Code du billet ou contenu du QR"
              className="min-w-0 flex-1 rounded-xl border border-white/15 bg-forest-950/60 px-3.5 py-2.5 font-mono text-[12.5px] uppercase text-ivory placeholder:text-mist/30 focus:border-gold/50 focus:outline-none"
            />
            <button
              onClick={() => verify()}
              disabled={loading || !code.trim()}
              className="flex items-center gap-2 rounded-xl bg-gold px-4 text-[12.5px] font-semibold text-forest-950 disabled:opacity-50"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Vérifier"}
            </button>
          </div>
          <button
            onClick={() => setScanning(true)}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-gold/40 py-2.5 text-[12.5px] font-semibold text-gold"
          >
            <Camera className="h-4 w-4" /> Scanner avec la caméra
          </button>

          {result && style && (
            <div className={`mt-5 rounded-xl border p-4 ${style.box}`}>
              <p className="flex items-center gap-2 text-[13px] font-semibold">
                <Icon className="h-4 w-4" /> {style.title}
              </p>
              {r && (
                <div className="mt-2 space-y-1 text-[12px] opacity-90">
                  <p>{r.participant_name} · {r.tier_name}</p>
                  <p>{r.event_title}</p>
                  {result.result === "validé" && (
                    <p>
                      Entrée {r.entries_used}/{r.quantity} validée à {timeLabel(result.checked_in_at)}
                      {result.remaining > 0 ? ` · ${result.remaining} place(s) restante(s) sur ce billet` : " · billet complet"}
                    </p>
                  )}
                  {result.result === "déjà utilisé" && (
                    <p>
                      Billet complet ou déjà contrôlé{r.entries_used ? ` (${r.entries_used}/${r.quantity})` : ""}
                      {result.checked_in_at ? ` · dernière validation le ${timeLabel(result.checked_in_at)}` : ""}
                    </p>
                  )}
                  {result.result === "annulé" && <p>Cette réservation a été annulée.</p>}
                  {result.result === "mauvais événement" && (
                    <p>Ce billet appartient à l'événement « {r.event_title} ». Changez l'événement contrôlé.</p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-white/10 bg-forest-900/50 p-5">
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-mist/45">
            Dernières validations
          </p>
          <div className="mt-3 space-y-2.5">
            {recent.length === 0 && (
              <p className="text-[12px] text-mist/40">Aucune entrée validée pour le moment.</p>
            )}
            {recent.map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-3 border-b border-white/5 pb-2 last:border-0">
                <div className="min-w-0">
                  <p className="truncate text-[12.5px] text-ivory">{item.participant_name}</p>
                  <p className="truncate text-[10.5px] text-mist/40">
                    {item.tier_name} · {item.entries_used}/{item.quantity} entrée(s) · {item.event_title}
                  </p>
                </div>
                <span className="shrink-0 font-data text-[10.5px] text-gold/70">
                  {timeLabel(item.checked_in_at)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {scanning && (
        <CameraScanner
          onDetected={(value) => {
            setScanning(false);
            setCode(value);
            verify(value);
          }}
          onClose={() => setScanning(false)}
        />
      )}
    </div>
  );
}
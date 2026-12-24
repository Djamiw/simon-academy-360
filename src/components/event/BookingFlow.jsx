import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Check, CreditCard, Loader2, Smartphone, Banknote, ChevronLeft } from "lucide-react";
import { createReservation } from "@/lib/publicQueries";
import { fcfa } from "@/lib/format";
import TicketQR from "@/components/event/TicketQR";
import { cn } from "@/lib/utils";
import { COACH_PORTRAIT } from "@/lib/sampleContent";

const METHODS = [
  { key: "Orange Money", icon: Smartphone, hint: "Paiement mobile simulé" },
  { key: "Moov Money", icon: Smartphone, hint: "Paiement mobile simulé" },
  { key: "Carte bancaire", icon: CreditCard, hint: "Simulation sécurisée" },
  { key: "Paiement sur place", icon: Banknote, hint: "À régler à l'entrée" },
];

export default function BookingFlow({ event, tiers }) {
  const book = useServerFn(createReservation);
  const [step, setStep] = useState(1);
  const [tier, setTier] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [form, setForm] = useState({ participantName: "", email: "", phone: "" });
  const [method, setMethod] = useState("Orange Money");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [ticket, setTicket] = useState(null);

  const total = (tier?.price_fcfa ?? 0) * quantity;

  const submit = async () => {
    setError("");
    if (!form.participantName.trim() || !form.email.trim() || !form.phone.trim()) {
      setError("Merci de renseigner votre nom, votre e-mail et votre téléphone.");
      return;
    }
    setLoading(true);
    try {
      setStep(4);
      const res = await book({
        data: {
          eventId: event.id,
          tierId: tier.id,
          participantName: form.participantName,
          email: form.email,
          phone: form.phone,
          quantity,
          paymentMethod: method,
        },
      });
      setTicket(res.reservation);
      setStep(5);
    } catch (e) {
      setError(e?.message || "La réservation n'a pas abouti. Réessayez.");
      setStep(3);
    } finally {
      setLoading(false);
    }
  };

  if (step === 5 && ticket) {
    return (
      <div className="rounded-3xl border border-gold/30 bg-gradient-to-br from-gold/[0.10] to-transparent p-6 sm:p-8">
        <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-gold">
          <Check className="h-4 w-4" /> Réservation confirmée
        </div>
        <h3 className="mt-3 font-display text-2xl text-ivory">Votre billet numérique</h3>
        <p className="mt-1.5 text-[13px] text-mist/60">{ticket.event_title}</p>

        <div className="mt-6 flex flex-col gap-6 rounded-2xl border border-white/15 bg-forest-950/60 p-5 sm:flex-row sm:items-center">
          <TicketQR value={ticket.qr_token || ticket.code} code={ticket.code} />
          <div className="flex-1 space-y-2 text-[12.5px]">
            <Row label="Participant" value={ticket.participant_name} />
            <Row label="Catégorie" value={`${ticket.tier_name} × ${ticket.quantity}`} />
            <Row label="Montant" value={fcfa(ticket.amount_fcfa)} />
            <Row label="Paiement" value={`${ticket.payment_method} (simulation)`} />
            <Row label="Référence" value={ticket.reference} />
          </div>
        </div>

        <div className="mt-5 flex items-center gap-3">
          <img
            src={COACH_PORTRAIT}
            alt="Coach Simon"
            className="h-10 w-10 rounded-full object-cover object-top ring-1 ring-gold/40"
          />
          <p className="text-[12px] text-mist/60">À très bientôt — Coach Simon</p>
        </div>

        <p className="mt-4 text-[11px] leading-relaxed text-mist/45">
          Prototype de démonstration : aucun paiement réel n'a été effectué. Présentez ce code au
          contrôle d'entrée. Conservez-le : il peut être vérifié sur la page de l'événement.
        </p>
        <button
          onClick={() => {
            setStep(1);
            setTicket(null);
            setTier(null);
          }}
          className="mt-5 rounded-full border border-white/20 px-5 py-2.5 text-[12px] font-medium text-ivory"
        >
          Réserver une autre place
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-3xl border border-white/10 bg-forest-900/50 p-6 sm:p-7">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-xl text-ivory">Réserver ma place</h3>
        <div className="flex items-center gap-1.5">
          {[1, 2, 3].map((s) => (
            <span
              key={s}
              className={cn("h-1.5 w-6 rounded-full transition-colors", step >= s ? "bg-gold" : "bg-white/15")}
            />
          ))}
        </div>
      </div>

      {step === 1 && (
        <div className="mt-5 space-y-2.5">
          {tiers.map((t) => {
            const remaining = (t.quantity ?? 0) - (t.sold ?? 0);
            return (
              <button
                key={t.id}
                onClick={() => {
                  setTier(t);
                  setStep(2);
                }}
                disabled={remaining <= 0}
                className="flex w-full items-center justify-between gap-3 rounded-xl border border-white/10 bg-forest-950/40 px-4 py-3 text-left transition-colors hover:border-gold/40 disabled:opacity-40"
              >
                <div className="min-w-0">
                  <p className="text-[13.5px] font-semibold text-ivory">{t.name}</p>
                  <p className="mt-0.5 truncate text-[11px] text-mist/45">{t.description}</p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="font-data text-[13px] font-semibold text-gold">{fcfa(t.price_fcfa)}</p>
                  <p className="text-[10px] text-mist/40">{remaining} restantes</p>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {step === 2 && tier && (
        <div className="mt-5">
          <button onClick={() => setStep(1)} className="mb-3 flex items-center gap-1 text-[11.5px] text-mist/50">
            <ChevronLeft className="h-3.5 w-3.5" /> Changer de catégorie
          </button>
          <div className="space-y-3">
            <Field label="Nom complet" value={form.participantName} onChange={(v) => setForm({ ...form, participantName: v })} placeholder="Djamilatou Sawadogo" />
            <Field label="Adresse e-mail" value={form.email} onChange={(v) => setForm({ ...form, email: v })} placeholder="vous@exemple.com" type="email" />
            <Field label="Téléphone (WhatsApp)" value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} placeholder="+226 70 00 00 00" />
            <div>
              <label className="text-[11px] font-semibold uppercase tracking-[0.14em] text-mist/45">Nombre de places</label>
              <div className="mt-1.5 flex items-center gap-3">
                {[1, 2, 3, 4].map((n) => (
                  <button
                    key={n}
                    onClick={() => setQuantity(n)}
                    className={cn(
                      "h-9 w-9 rounded-lg border text-[12.5px] transition-colors",
                      quantity === n ? "border-gold bg-gold text-forest-950" : "border-white/15 text-mist/70"
                    )}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4">
            <span className="text-[12px] text-mist/55">Total</span>
            <span className="font-data text-[15px] font-semibold text-gold">{fcfa(total)}</span>
          </div>
          <button
            onClick={() => setStep(3)}
            disabled={!form.participantName || !form.email || !form.phone}
            className="mt-4 w-full rounded-full bg-gold py-3 text-[13px] font-semibold text-forest-950 disabled:opacity-40"
          >
            Continuer
          </button>
        </div>
      )}

      {step === 3 && tier && (
        <div className="mt-5">
          <button onClick={() => setStep(2)} className="mb-3 flex items-center gap-1 text-[11.5px] text-mist/50">
            <ChevronLeft className="h-3.5 w-3.5" /> Retour
          </button>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-mist/45">Mode de paiement</p>
          <div className="mt-2 space-y-2">
            {METHODS.map((m) => {
              const Icon = m.icon;
              return (
                <button
                  key={m.key}
                  onClick={() => setMethod(m.key)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left transition-colors",
                    method === m.key ? "border-gold/60 bg-gold/[0.08]" : "border-white/10 bg-forest-950/40 hover:border-white/25"
                  )}
                >
                  <Icon className={cn("h-4 w-4", method === m.key ? "text-gold" : "text-mist/50")} />
                  <div className="flex-1">
                    <p className="text-[12.5px] text-ivory">{m.key}</p>
                    <p className="text-[10.5px] text-mist/40">{m.hint}</p>
                  </div>
                  {method === m.key && <Check className="h-4 w-4 text-gold" />}
                </button>
              );
            })}
          </div>
          {error && <p className="mt-3 text-[12px] text-red-300">{error}</p>}
          <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4">
            <span className="text-[12px] text-mist/55">{tier.name} × {quantity}</span>
            <span className="font-data text-[15px] font-semibold text-gold">{fcfa(total)}</span>
          </div>
          <button
            onClick={submit}
            disabled={loading}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-gold py-3 text-[13px] font-semibold text-forest-950 disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Payer et confirmer (simulation)
          </button>
          <p className="mt-3 text-center text-[10.5px] text-mist/35">
            Aucun débit réel. Transaction simulée pour la démonstration.
          </p>
        </div>
      )}

      {step === 4 && (
        <div className="flex flex-col items-center py-14">
          <Loader2 className="h-7 w-7 animate-spin text-gold" />
          <p className="mt-4 text-[13px] text-mist/60">Traitement du paiement simulé…</p>
        </div>
      )}
    </div>
  );
}

function Field({ label, value, onChange, placeholder, type = "text" }) {
  return (
    <div>
      <label className="text-[11px] font-semibold uppercase tracking-[0.14em] text-mist/45">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="mt-1.5 w-full rounded-xl border border-white/15 bg-forest-950/60 px-3.5 py-2.5 text-[13px] text-ivory placeholder:text-mist/30 focus:border-gold/50 focus:outline-none"
      />
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-white/5 pb-1.5 last:border-0">
      <span className="text-mist/45">{label}</span>
      <span className="text-right font-medium text-ivory">{value}</span>
    </div>
  );
}
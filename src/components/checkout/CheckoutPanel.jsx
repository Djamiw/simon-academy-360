import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, CheckCircle2, CreditCard, Loader2, ShieldCheck } from "lucide-react";
import { startCoursePayment } from "@/lib/checkout";
import { fcfa } from "@/lib/format";
import { Image } from "@/components/ui/image";

// Tunnel de paiement d'une formation payante.
// Le montant est calculé côté serveur ; l'accès est débloqué après vérification
// du paiement par le prestataire sur la page de retour.
export default function CheckoutPanel({ data }) {
  const pay = useServerFn(startCoursePayment);
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { course, enrolled, isFree, price, originalPrice, buyer, pending } = data;

  if (enrolled) {
    return (
      <div className="mt-6 rounded-3xl border border-emerald-400/25 bg-emerald-500/[0.06] p-8 text-center">
        <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-300" />
        <h1 className="mt-3 font-display text-2xl text-ivory">Vous êtes déjà inscrit</h1>
        <p className="mt-2 text-[13px] text-mist/60">Cette formation est déjà accessible depuis votre espace.</p>
        <Link
          to="/apprentissage/$courseId"
          params={{ courseId: course.id }}
          className="mt-5 inline-flex items-center gap-2 rounded-full bg-gold px-6 py-3 text-[13px] font-semibold text-forest-950"
        >
          Accéder à la formation <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  if (isFree) {
    return (
      <div className="mt-6 rounded-3xl border border-gold/25 bg-gold/[0.05] p-8 text-center">
        <h1 className="font-display text-2xl text-ivory">{course.title}</h1>
        <p className="mt-2 text-[13px] text-mist/60">Cette formation est en accès libre : aucune paiement n'est requis.</p>
        <Link
          to="/apprentissage/$courseId"
          params={{ courseId: course.id }}
          className="mt-5 inline-flex items-center gap-2 rounded-full bg-gold px-6 py-3 text-[13px] font-semibold text-forest-950"
        >
          Commencer gratuitement <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  const start = async () => {
    setError("");
    // L'aperçu s'affiche dans un cadre : le paiement doit s'ouvrir dans un
    // onglet de premier niveau. L'onglet est ouvert dès le clic (bloqueurs de
    // fenêtres), puis redirigé vers la page de paiement.
    const isFramed = window.self !== window.top;
    let tab = null;
    if (isFramed) {
      tab = window.open("", "_blank");
      if (!tab) {
        setError("Autorisez les fenêtres surgissantes pour poursuivre le paiement.");
        return;
      }
      tab.opener = null;
    }
    setBusy(true);
    try {
      const res = await pay({ data: { courseId: course.id } });
      if (res.enrolled || res.free) {
        tab?.close();
        navigate({ to: "/apprentissage/$courseId", params: { courseId: course.id } });
        return;
      }
      if (!res.ok || !res.redirectUrl) {
        tab?.close();
        setError(res.message ?? "Le paiement n'a pas pu être initié. Réessayez.");
        return;
      }
      if (tab) tab.location.replace(res.redirectUrl);
      else window.location.assign(res.redirectUrl);
    } catch (e) {
      tab?.close();
      setError(e?.message ?? "Le paiement n'a pas pu être initié. Réessayez.");
    } finally {
      setBusy(false);
    }
  };

  const discounted = price < originalPrice;

  return (
    <div className="mt-5 grid gap-5 lg:grid-cols-[1.2fr_1fr]">
      <div className="rounded-3xl border border-white/10 bg-forest-900/50 p-6">
        <div className="flex gap-4">
          <div className="h-24 w-36 shrink-0 overflow-hidden rounded-xl border border-white/10">
            <Image src={course.cover_url} alt={course.title} className="h-full w-full" />
          </div>
          <div className="min-w-0">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-gold/70">
              {course.category || "Formation"}
            </p>
            <h1 className="mt-1.5 font-display text-[20px] leading-snug text-ivory">{course.title}</h1>
            {course.instructor && <p className="mt-1 text-[12px] text-mist/50">Avec {course.instructor}</p>}
            <p className="mt-2 text-[11.5px] text-mist/45">
              {course.duration_hours ? `${course.duration_hours} h · ` : ""}
              {course.modules_count ? `${course.modules_count} modules` : ""}
            </p>
          </div>
        </div>

        <div className="mt-6 space-y-2.5 border-t border-white/10 pt-5 text-[12.5px]">
          <div className="flex items-center justify-between">
            <span className="text-mist/55">Prix de la formation</span>
            <span className="font-data text-ivory">
              {discounted && (
                <span className="mr-2 text-mist/35 line-through">{fcfa(originalPrice)}</span>
              )}
              {fcfa(price)}
            </span>
          </div>
          <div className="flex items-center justify-between border-t border-white/5 pt-2.5">
            <span className="font-semibold text-ivory">Total à régler</span>
            <span className="font-data text-[17px] font-semibold text-gold">{fcfa(price)}</span>
          </div>
        </div>

        <p className="mt-4 text-[11px] leading-relaxed text-mist/40">
          L'accès complet à la formation (leçons, ressources, quiz, certificat) est débloqué dès que le
          paiement est confirmé.
        </p>
      </div>

      <div className="rounded-3xl border border-gold/25 bg-gold/[0.05] p-6">
        <p className="flex items-center gap-2 text-[12px] font-semibold text-ivory">
          <CreditCard className="h-4 w-4 text-gold" /> Paiement sécurisé en ligne
        </p>
        <p className="mt-2 text-[12px] leading-relaxed text-mist/60">
          Vous serez redirigé vers la page de paiement sécurisée par carte bancaire. Aucune donnée
          bancaire n'est enregistrée par l'académie.
        </p>

        <div className="mt-4 rounded-xl border border-white/10 bg-forest-950/50 px-3.5 py-3 text-[12px]">
          <p className="text-mist/45">Acheteur</p>
          <p className="mt-0.5 font-medium text-ivory">{buyer.name || buyer.email}</p>
          <p className="text-[11px] text-mist/50">{buyer.email}</p>
        </div>

        {pending && (
          <p className="mt-3 text-[11px] text-amber-300/80">
            Un paiement est en attente pour cette formation. Vous pouvez le reprendre ci-dessous.
          </p>
        )}

        {error && <p className="mt-3 text-[12px] text-red-300">{error}</p>}

        <button
          onClick={start}
          disabled={busy}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-gold py-3.5 text-[13.5px] font-semibold text-forest-950 transition-colors hover:bg-gold-soft disabled:opacity-60"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
          Payer {fcfa(price)}
        </button>

        <p className="mt-3 flex items-center justify-center gap-1.5 text-[10.5px] text-mist/40">
          <ShieldCheck className="h-3.5 w-3.5" /> Paiement traité par un prestataire sécurisé
        </p>
      </div>
    </div>
  );
}
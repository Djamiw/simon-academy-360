import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { CheckCircle2, Clock, RefreshCw, XCircle } from "lucide-react";
import { confirmCoursePayment } from "@/lib/checkout";

export const Route = createFileRoute("/_authed/formations/$courseId_/merci")({
  validateSearch: (search) => ({
    session_id: typeof search.session_id === "string" ? search.session_id : undefined,
    checkout_id: typeof search.checkout_id === "string" ? search.checkout_id : undefined,
  }),
  loaderDeps: ({ search }) => ({ checkoutId: search.session_id || search.checkout_id }),
  loader: async ({ params, deps }) =>
    confirmCoursePayment({ data: { courseId: params.courseId, checkoutId: deps.checkoutId } }),
  component: PaymentReturn,
  head: () => ({ meta: [{ title: "Confirmation de paiement" }] }),
});

// Retour du prestataire de paiement : l'inscription n'est créée qu'ici, après
// vérification du paiement côté serveur.
function PaymentReturn() {
  const result = Route.useLoaderData();
  const router = useRouter();
  const { courseId } = Route.useParams();

  if (result.enrolled) {
    return (
      <div className="mx-auto max-w-xl px-5 py-16 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-300" />
        <h1 className="mt-4 font-display text-2xl text-ivory">Paiement confirmé</h1>
        <p className="mt-2 text-[13px] leading-relaxed text-mist/60">
          Votre inscription est enregistrée. La formation, ses leçons, ses quiz et son certificat sont
          maintenant accessibles.
        </p>
        <Link
          to="/apprentissage/$courseId"
          params={{ courseId }}
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-gold px-6 py-3 text-[13px] font-semibold text-forest-950"
        >
          Commencer la formation
        </Link>
      </div>
    );
  }

  if (result.free) {
    return (
      <div className="mx-auto max-w-xl px-5 py-16 text-center">
        <h1 className="font-display text-2xl text-ivory">Formation en accès libre</h1>
        <Link
          to="/apprentissage/$courseId"
          params={{ courseId }}
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-gold px-6 py-3 text-[13px] font-semibold text-forest-950"
        >
          Commencer la formation
        </Link>
      </div>
    );
  }

  if (result.pending) {
    return (
      <div className="mx-auto max-w-xl px-5 py-16 text-center">
        <Clock className="mx-auto h-10 w-10 text-amber-300" />
        <h1 className="mt-4 font-display text-2xl text-ivory">Paiement en cours de confirmation</h1>
        <p className="mt-2 text-[13px] leading-relaxed text-mist/60">
          {result.message || "Le prestataire n'a pas encore confirmé le paiement."} Dès qu'il sera
          validé, votre inscription sera débloquée automatiquement sur cette page.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={() => router.invalidate()}
            className="inline-flex items-center gap-2 rounded-full bg-gold px-6 py-3 text-[13px] font-semibold text-forest-950"
          >
            <RefreshCw className="h-4 w-4" /> Actualiser
          </button>
          <Link
            to="/formations/$courseId/paiement"
            params={{ courseId }}
            className="rounded-full border border-white/20 px-5 py-3 text-[12.5px] text-ivory"
          >
            Retour au paiement
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl px-5 py-16 text-center">
      <XCircle className="mx-auto h-10 w-10 text-red-300" />
      <h1 className="mt-4 font-display text-2xl text-ivory">Paiement non confirmé</h1>
      <p className="mt-2 text-[13px] leading-relaxed text-mist/60">
        {result.message || "Le paiement n'a pas abouti. Aucun accès n'a été débloqué."}
      </p>
      <Link
        to="/formations/$courseId/paiement"
        params={{ courseId }}
        className="mt-6 inline-flex items-center gap-2 rounded-full bg-gold px-6 py-3 text-[13px] font-semibold text-forest-950"
      >
        Réessayer le paiement
      </Link>
    </div>
  );
}
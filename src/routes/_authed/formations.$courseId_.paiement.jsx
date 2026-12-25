import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { getCourseCheckout } from "@/lib/checkout";
import CheckoutPanel from "@/components/checkout/CheckoutPanel";

export const Route = createFileRoute("/_authed/formations/$courseId_/paiement")({
  loader: async ({ params }) => getCourseCheckout({ data: { courseId: params.courseId } }),
  component: CheckoutPage,
  head: () => ({ meta: [{ title: "Paiement de la formation" }] }),
});

function CheckoutPage() {
  const data = Route.useLoaderData();
  return (
    <div className="mx-auto max-w-[1000px] px-4 pt-6 sm:px-8">
      <Link
        to="/formations/$courseId"
        params={{ courseId: data.course.slug || data.course.id }}
        className="flex items-center gap-1.5 text-[11.5px] text-mist/45 hover:text-ivory"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Retour à la formation
      </Link>
      <CheckoutPanel data={data} />
    </div>
  );
}
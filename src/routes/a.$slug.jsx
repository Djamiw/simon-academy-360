import { createFileRoute, notFound } from "@tanstack/react-router";
import { getAcademyShowcase } from "@/lib/publicQueries";
import PrestigeAcademy from "@/components/academy/PrestigeAcademy";

export const Route = createFileRoute("/a/$slug")({
  loader: async ({ params }) => {
    const data = await getAcademyShowcase({ data: { slug: params.slug } });
    if (!data) throw notFound();
    return data;
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: loaderData?.academy?.name ?? "Académie" },
      { name: "description", content: loaderData?.academy?.description ?? "" },
    ],
  }),
  component: AcademyShowcase,
});

// La vitrine d'une académie utilise exactement le modèle « Prestige » :
// mêmes composants, mêmes animations et même composition que l'académie de
// référence, avec les contenus propres à l'académie consultée.
function AcademyShowcase() {
  const data = Route.useLoaderData();
  return <PrestigeAcademy data={data} />;
}
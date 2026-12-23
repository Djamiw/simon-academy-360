import { createFileRoute, Link } from "@tanstack/react-router";
import SiteHeader from "@/components/site/SiteHeader";
import OnboardingFlow from "@/components/onboarding/OnboardingFlow";
import { getPaths } from "@/lib/publicQueries";

export const Route = createFileRoute("/rejoindre")({
  loader: async () => getPaths(),
  component: JoinPage,
  head: () => ({
    meta: [
      { title: "Rejoindre l'académie — Simon Academy 360°" },
      { name: "description", content: "Créez votre profil, faites votre diagnostic et recevez un parcours personnalisé." },
    ],
  }),
});

function JoinPage() {
  const { paths } = Route.useLoaderData();

  return (
    <div className="min-h-screen bg-forest-950">
      <SiteHeader />
      <main className="pt-24">
        <div className="mx-auto max-w-2xl px-5 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-gold/80">Rejoindre l'académie</p>
        </div>
        <OnboardingFlow paths={paths} />
        <div className="pb-16 text-center">
          <p className="text-[11.5px] text-mist/35">
            Déjà membre ?{" "}
            <Link to="/login" className="text-gold/80">Se connecter</Link>
          </p>
        </div>
      </main>
    </div>
  );
}
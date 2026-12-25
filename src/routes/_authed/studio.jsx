import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { Clapperboard, Lock } from "lucide-react";
import { getMyWorkspace } from "@/lib/studio";
import StudioTabs from "@/components/studio/StudioTabs";

export const Route = createFileRoute("/_authed/studio")({
  loader: async () => getMyWorkspace(),
  component: StudioLayout,
  head: () => ({ meta: [{ title: "Studio pédagogique" }] }),
});

function StudioLayout() {
  const workspace = Route.useLoaderData();

  if (!workspace.isCoach) {
    return (
      <div className="mx-auto max-w-xl px-5 py-24 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-gold/30 text-gold">
          <Lock className="h-5 w-5" />
        </span>
        <h1 className="mt-5 font-display text-2xl text-ivory">Espace réservé</h1>
        <p className="mt-2 text-[13px] leading-relaxed text-mist/55">
          Le studio pédagogique est réservé aux responsables et formateurs autorisés d'une académie.
        </p>
        <Link to="/accueil" className="mt-6 inline-block rounded-full bg-gold px-5 py-2.5 text-[12.5px] font-semibold text-forest-950">
          Retour à mon espace
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1240px] px-4 pb-10 pt-8 sm:px-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.28em] text-gold/70">
            <Clapperboard className="h-3.5 w-3.5" /> {workspace.academy?.name} · Studio pédagogique
          </p>
          <h1 className="mt-2 font-display text-[clamp(1.7rem,3.6vw,2.4rem)] text-ivory">
            Créez des formations d'exception.
          </h1>
        </div>
      </div>
      <div className="mt-5">
        <StudioTabs />
      </div>
      <div className="mt-6">
        <Outlet />
      </div>
    </div>
  );
}
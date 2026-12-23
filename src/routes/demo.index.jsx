import { createFileRoute, Link } from "@tanstack/react-router";
import { GraduationCap, Briefcase, Users, ArrowRight, Sparkles } from "lucide-react";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";

export const Route = createFileRoute("/demo/")({
  component: DemoChooser,
  head: () => ({
    meta: [
      { title: "Espaces de démonstration — Simon Academy 360°" },
      { name: "description", content: "Découvrez les espaces étudiant, coach et collaborateur avec des données de démonstration." },
    ],
  }),
});

const SPACES = [
  {
    to: "/demo/etudiant",
    icon: GraduationCap,
    title: "Espace étudiant",
    text: "Parcours personnalisé, formation en cours, mentor IA, transformation et bibliothèque.",
    tag: "Djamilatou S.",
  },
  {
    to: "/demo/coach",
    icon: Briefcase,
    title: "Espace coach",
    text: "Pilotage complet : revenus, inscriptions, étudiants à accompagner, collaborateurs IA.",
    tag: "Coach Simon",
  },
  {
    to: "/demo/collaborateur",
    icon: Users,
    title: "Espace collaborateur",
    text: "Emploi du temps, promotions, présences et tâches pédagogiques du jour.",
    tag: "Rasmané O.",
  },
];

function DemoChooser() {
  return (
    <div className="bg-forest-900">
      <SiteHeader />
      <main className="pt-28">
        <section className="mx-auto max-w-[1100px] px-5 pb-16 sm:px-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.32em] text-gold/80">Démonstration</p>
          <h1 className="mt-4 max-w-2xl font-display text-[clamp(2.1rem,5vw,3.4rem)] leading-[1.05] text-ivory">
            Trois espaces, <span className="italic text-gold">une même plateforme.</span>
          </h1>
          <p className="mt-5 max-w-xl text-[14.5px] leading-relaxed text-mist/60">
            Explorez librement chaque profil avec des données fictives réalistes. Aucune action
            réelle n'est déclenchée, aucun paiement n'est effectué.
          </p>

          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {SPACES.map((s) => {
              const Icon = s.icon;
              return (
                <Link
                  key={s.to}
                  to={s.to}
                  className="group flex flex-col justify-between rounded-3xl border border-white/10 bg-forest-900/50 p-6 transition-all hover:-translate-y-1 hover:border-gold/35"
                >
                  <div>
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-gold/25 text-gold">
                      <Icon className="h-5 w-5" strokeWidth={1.6} />
                    </span>
                    <h2 className="mt-5 font-display text-xl text-ivory">{s.title}</h2>
                    <p className="mt-2 text-[12.5px] leading-relaxed text-mist/55">{s.text}</p>
                  </div>
                  <div className="mt-6 flex items-center justify-between">
                    <span className="text-[11px] text-mist/35">{s.tag}</span>
                    <ArrowRight className="h-4 w-4 text-gold transition-transform group-hover:translate-x-1" />
                  </div>
                </Link>
              );
            })}
          </div>

          <div className="mt-10 flex flex-col items-center gap-3 rounded-2xl border border-gold/25 bg-gold/[0.06] p-6 text-center">
            <Sparkles className="h-5 w-5 text-gold" />
            <p className="text-[13px] text-mist/70">
              Pour tester les parcours réels (inscription, réservation, progression enregistrée),
              créez votre propre espace.
            </p>
            <Link to="/rejoindre" className="rounded-full bg-gold px-5 py-2.5 text-[12.5px] font-semibold text-forest-950">
              Créer mon espace
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
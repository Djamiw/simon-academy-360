import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Search, SlidersHorizontal } from "lucide-react";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import CourseCard from "@/components/home/CourseCard";
import { getCatalog } from "@/lib/publicQueries";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/formations/")({
  loader: async () => getCatalog(),
  component: CatalogPage,
  head: () => ({
    meta: [
      { title: "Catalogue des formations — Simon Academy 360°" },
      {
        name: "description",
        content:
          "Les formations du Coach Simon Ouédraogo : La Puissance de l'Auto-Éducation, Changer sa vie, et l'accompagnement de la communauté Ma Richesse Massife.",
      },
    ],
  }),
});

const LEVELS = ["Tous les niveaux", "Débutant", "Intermédiaire", "Tous niveaux"];

function CatalogPage() {
  const { courses } = Route.useLoaderData();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("Toutes");
  const [level, setLevel] = useState(LEVELS[0]);

  const categories = useMemo(
    () => ["Toutes", ...Array.from(new Set(courses.map((c) => c.category)))],
    [courses]
  );

  const filtered = courses.filter((c) => {
    const matchSearch =
      !search ||
      c.title.toLowerCase().includes(search.toLowerCase()) ||
      c.description?.toLowerCase().includes(search.toLowerCase());
    const matchCat = category === "Toutes" || c.category === category;
    const matchLevel = level === LEVELS[0] || c.level === level;
    return matchSearch && matchCat && matchLevel;
  });

  return (
    <div className="bg-forest-900">
      <SiteHeader />
      <main className="pt-28">
        <section className="mx-auto max-w-[1240px] px-5 pb-10 sm:px-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.32em] text-gold/80">Catalogue</p>
          <h1 className="mt-4 max-w-2xl font-display text-[clamp(2.2rem,5vw,3.6rem)] leading-[1.05] text-ivory">
            Choisissez la compétence <span className="italic text-gold">qui change tout.</span>
          </h1>
          <p className="mt-5 max-w-xl text-[14.5px] leading-relaxed text-mist/60">
            Chaque formation combine vidéos, exercices, ressources téléchargeables et
            accompagnement du mentor IA. Certificat à la clé.
          </p>
        </section>

        <section className="sticky top-[74px] z-30 border-y border-white/10 bg-forest-950/90 backdrop-blur-xl">
          <div className="mx-auto max-w-[1240px] px-5 py-4 sm:px-8">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
              <div className="flex flex-1 items-center gap-2 rounded-full border border-white/15 bg-forest-900/60 px-4 py-2.5">
                <Search className="h-4 w-4 text-mist/40" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Rechercher une formation…"
                  className="w-full bg-transparent text-[13px] text-ivory placeholder:text-mist/35 focus:outline-none"
                />
              </div>
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                <SlidersHorizontal className="h-4 w-4 shrink-0 text-mist/40" />
                {LEVELS.map((l) => (
                  <button
                    key={l}
                    onClick={() => setLevel(l)}
                    className={cn(
                      "shrink-0 rounded-full border px-3 py-1.5 text-[11.5px] transition-colors",
                      level === l ? "border-gold bg-gold text-forest-950" : "border-white/15 text-mist/60"
                    )}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>
            <div className="mt-3 flex gap-2 overflow-x-auto pb-1 no-scrollbar">
              {categories.map((c) => (
                <button
                  key={c}
                  onClick={() => setCategory(c)}
                  className={cn(
                    "shrink-0 rounded-full px-3.5 py-1.5 text-[11.5px] transition-colors",
                    category === c ? "bg-white/15 text-ivory" : "text-mist/50 hover:text-ivory"
                  )}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-[1240px] px-5 py-12 sm:px-8">
          <p className="text-[12px] text-mist/40">{filtered.length} formation(s) disponible(s)</p>
          {filtered.length === 0 ? (
            <div className="mt-8 rounded-2xl border border-dashed border-white/15 p-14 text-center">
              <p className="font-display text-lg text-ivory">Aucune formation ne correspond</p>
              <p className="mt-2 text-[13px] text-mist/50">Essayez un autre mot-clé ou une autre catégorie.</p>
            </div>
          ) : (
            <div className="mt-6 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((course) => (
                <div key={course.id} className="[&>a]:w-full">
                  <CourseCard course={{ ...course, id: course.slug || course.id }} />
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="border-t border-white/10 bg-forest-950">
          <div className="mx-auto max-w-[1240px] px-5 py-16 text-center sm:px-8">
            <h2 className="font-display text-2xl text-ivory">
              Vous hésitez encore ? <span className="italic text-gold">Faites le diagnostic.</span>
            </h2>
            <p className="mx-auto mt-3 max-w-md text-[13.5px] text-mist/55">
              Cinq questions suffisent pour identifier le parcours le plus adapté à votre situation.
            </p>
            <Link to="/rejoindre" className="mt-6 inline-block rounded-full bg-gold px-6 py-3 text-[13px] font-semibold text-forest-950">
              Trouver mon parcours
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
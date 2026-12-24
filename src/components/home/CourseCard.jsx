import { Link } from "@tanstack/react-router";
import { Clock, Layers, Star } from "lucide-react";
import { Image } from "@/components/ui/image";
import { useAcademyTheme } from "@/components/academy/AcademyThemeContext";

// Carte formation partagée. Sur Simon Academy elle mène à la page de détail ;
// sur une autre académie elle reste une carte de présentation (pas de sortie
// vers une route d'une autre académie).
export default function CourseCard({ course }) {
  const { isDefault } = useAcademyTheme();

  const card = (
    <>
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-academy-fg/10 bg-academy-surface">
        {course.cover_url ? (
          <Image
            src={course.cover_url}
            alt={course.title}
            className="h-full w-full transition-transform duration-700 group-hover:scale-105"
          />
        ) : (
          <div
            className="flex h-full w-full items-center justify-center transition-transform duration-700 group-hover:scale-105"
            style={{
              background:
                "radial-gradient(120% 100% at 80% 10%, rgb(var(--ac-accent) / 0.35) 0%, transparent 55%), rgb(var(--ac-surface-2))",
            }}
          >
            <span className="font-display text-[44px] leading-none text-academy-accent/80">
              {(course.title || "F").slice(0, 1).toUpperCase()}
            </span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-academy-deep/90 via-academy-deep/10 to-transparent" />
        {course.category && (
          <span className="absolute left-3 top-3 rounded-full bg-academy-deep/70 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-academy-accent backdrop-blur">
            {course.category}
          </span>
        )}
        {course.is_free && (
          <span className="absolute right-3 top-3 rounded-full bg-academy-accent px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-academy-deep">
            Gratuit
          </span>
        )}
        <div className="absolute inset-x-4 bottom-3 flex items-center gap-3 text-[11px] text-academy-muted/85">
          {course.duration_hours ? (
            <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{course.duration_hours} h</span>
          ) : null}
          {course.modules_count ? (
            <span className="flex items-center gap-1"><Layers className="h-3 w-3" />{course.modules_count} modules</span>
          ) : null}
          {course.rating ? (
            <span className="flex items-center gap-1 text-academy-accent"><Star className="h-3 w-3 fill-current" />{course.rating}</span>
          ) : null}
        </div>
      </div>
      <div className="mt-4">
        <h3 className="font-display text-[17px] leading-snug text-academy-fg transition-colors group-hover:text-academy-accent">
          {course.title}
        </h3>
        {course.description && (
          <p className="mt-1.5 line-clamp-2 text-[12.5px] leading-relaxed text-academy-muted/60">
            {course.description}
          </p>
        )}
        <p className="mt-3 font-data text-[13px] font-semibold text-academy-accent/90">
          {course.is_free || !course.price_fcfa ? "Accès libre" : `${Number(course.price_fcfa).toLocaleString("fr-FR")} FCFA`}
          {course.level && (
            <span className="ml-2 font-body text-[11px] font-normal text-academy-muted/50">· {course.level}</span>
          )}
        </p>
      </div>
    </>
  );

  const className = "group block w-[268px] shrink-0 snap-start sm:w-[300px]";

  if (isDefault) {
    return (
      <Link to="/formations/$courseId" params={{ courseId: course.slug || course.id }} className={className}>
        {card}
      </Link>
    );
  }
  return <article className={className}>{card}</article>;
}
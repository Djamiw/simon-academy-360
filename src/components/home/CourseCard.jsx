import { Link } from "@tanstack/react-router";
import { Clock, Layers, Star } from "lucide-react";
import { Image } from "@/components/ui/image";

export default function CourseCard({ course }) {
  return (
    <Link
      to="/formations/$courseId"
      params={{ courseId: course.slug || course.id }}
      className="group block w-[268px] shrink-0 snap-start sm:w-[300px]"
    >
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-white/10">
        <Image
          src={course.cover_url}
          alt={course.title}
          className="h-full w-full transition-transform duration-700 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-forest-950/90 via-forest-950/10 to-transparent" />
        <span className="absolute left-3 top-3 rounded-full bg-forest-950/70 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-gold backdrop-blur">
          {course.category}
        </span>
        {course.is_free && (
          <span className="absolute right-3 top-3 rounded-full bg-gold px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-forest-950">
            Gratuit
          </span>
        )}
        <div className="absolute inset-x-4 bottom-3 flex items-center gap-3 text-[11px] text-mist/80">
          <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{course.duration_hours} h</span>
          <span className="flex items-center gap-1"><Layers className="h-3 w-3" />{course.modules_count} modules</span>
          <span className="flex items-center gap-1 text-gold"><Star className="h-3 w-3 fill-current" />{course.rating}</span>
        </div>
      </div>
      <div className="mt-4">
        <h3 className="font-display text-[17px] leading-snug text-ivory transition-colors group-hover:text-gold">
          {course.title}
        </h3>
        <p className="mt-1.5 line-clamp-2 text-[12.5px] leading-relaxed text-mist/55">
          {course.description}
        </p>
        <p className="mt-3 font-data text-[13px] font-semibold text-gold/90">
          {course.is_free ? "Accès libre" : `${course.price_fcfa.toLocaleString("fr-FR")} FCFA`}
          <span className="ml-2 font-body text-[11px] font-normal text-mist/40">
            · {course.level}
          </span>
        </p>
      </div>
    </Link>
  );
}
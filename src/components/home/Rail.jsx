import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export default function Rail({ children }) {
  const ref = useRef(null);

  const scroll = (dir) => {
    const el = ref.current;
    if (!el) return;
    el.scrollBy({ left: dir * (el.clientWidth * 0.8), behavior: "smooth" });
  };

  return (
    <div className="relative">
      <div
        ref={ref}
        className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-5 overflow-x-auto px-5 pb-2 sm:mx-0 sm:px-0"
      >
        {children}
      </div>
      <div className="mt-6 hidden justify-end gap-2 sm:flex">
        <button
          onClick={() => scroll(-1)}
          aria-label="Précédent"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-academy-fg/15 text-academy-muted/70 transition-colors hover:border-academy-accent/50 hover:text-academy-accent"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <button
          onClick={() => scroll(1)}
          aria-label="Suivant"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-academy-fg/15 text-academy-muted/70 transition-colors hover:border-academy-accent/50 hover:text-academy-accent"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
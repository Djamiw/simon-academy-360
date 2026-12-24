import { Monitor, Tablet, Smartphone } from "lucide-react";
import { cn } from "@/lib/utils";
import PrestigeAcademy from "@/components/academy/PrestigeAcademy";

// Prévisualisation réelle : rend le modèle « Prestige » avec exactement les
// mêmes composants que la vitrine publique /a/<slug>. Les boutons de largeur
// changent le cadre d'aperçu (le rendu mobile réel passe par le Studio).
const FRAME_WIDTH = { desktop: "100%", tablet: "768px", mobile: "375px" };

export default function AcademyPreview({
  academy = {},
  courses = [],
  events = [],
  books = [],
  podcasts = [],
  paths = [],
  device = "desktop",
  devicePicker,
  onDeviceChange,
  heightClass = "max-h-[78vh]",
}) {
  const widths = [
    { key: "desktop", icon: Monitor, label: "Ordinateur" },
    { key: "tablet", icon: Tablet, label: "Tablette" },
    { key: "mobile", icon: Smartphone, label: "Smartphone" },
  ];

  return (
    <div>
      {devicePicker && (
        <div className="mb-3 flex items-center gap-1 rounded-xl border border-[var(--sa-border)] bg-[var(--sa-surface)] p-1">
          {widths.map((d) => {
            const Icon = d.icon;
            return (
              <button
                key={d.key}
                type="button"
                onClick={() => onDeviceChange?.(d.key)}
                className={cn(
                  "flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-medium transition-colors",
                  device === d.key ? "bg-[var(--sa-primary)] text-white" : "text-[var(--sa-muted)]"
                )}
              >
                <Icon className="h-3.5 w-3.5" /> {d.label}
              </button>
            );
          })}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-[var(--sa-border)] bg-black/40 p-2 sm:p-3">
        <div
          className="mx-auto w-full overflow-hidden rounded-xl bg-black shadow-2xl transition-all duration-300"
          style={{ maxWidth: FRAME_WIDTH[device] }}
        >
          <div className={cn("overflow-y-auto overflow-x-hidden", heightClass)}>
            <PrestigeAcademy embedded data={{ academy, courses, events, books, podcasts, paths }} />
          </div>
        </div>
      </div>
    </div>
  );
}
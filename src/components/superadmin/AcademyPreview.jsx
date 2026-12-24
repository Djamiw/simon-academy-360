import { Monitor, Tablet, Smartphone, Globe } from "lucide-react";
import { cn } from "@/lib/utils";
import { fcfa } from "@/lib/format";

// Aperçu de la future page d'accueil d'une académie. N'utilise que des champs
// publics (marque, identité, cours publiés) — jamais de données privées d'étudiants.
export default function AcademyPreview({ academy = {}, courses = [], events = [], device = "desktop", devicePicker, onDeviceChange }) {
  const bg = academy.background_color || "#091612";
  const fg = academy.text_color || "#FAF6EB";
  const primary = academy.primary_color || "#F1C67F";
  const secondary = academy.secondary_color || "#122A24";
  const accent = academy.accent_color || primary;
  const name = academy.name || "Nom de l'académie";
  const widths = { desktop: "w-full", tablet: "w-[540px]", mobile: "w-[300px]" };

  return (
    <div>
      {devicePicker && (
        <div className="mb-3 flex items-center gap-1 rounded-xl border border-[var(--sa-border)] bg-[var(--sa-surface)] p-1">
          {[
            { key: "desktop", icon: Monitor, label: "Ordinateur" },
            { key: "tablet", icon: Tablet, label: "Tablette" },
            { key: "mobile", icon: Smartphone, label: "Smartphone" },
          ].map((d) => {
            const Icon = d.icon;
            return (
              <button
                key={d.key}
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

      <div className="mx-auto overflow-hidden rounded-2xl border border-[var(--sa-border)] bg-black/30 p-3 transition-all duration-300" style={{ maxWidth: "100%" }}>
        <div
          className={cn("mx-auto overflow-hidden rounded-xl shadow-2xl transition-all duration-300", widths[device])}
          style={{ background: bg, color: fg, fontFamily: academy.body_font || "Manrope, sans-serif" }}
        >
          <div className="flex items-center justify-between px-4 py-3" style={{ borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
            <div className="flex items-center gap-2">
              {academy.logo_url ? (
                <img src={academy.logo_url} alt="" className="h-7 w-7 rounded-lg object-cover" />
              ) : (
                <span className="flex h-7 w-7 items-center justify-center rounded-lg text-[11px] font-bold" style={{ background: primary, color: bg }}>
                  {name.slice(0, 1).toUpperCase()}
                </span>
              )}
              <span className="text-[13px] font-semibold" style={{ fontFamily: academy.heading_font || "inherit" }}>
                {name}
              </span>
            </div>
            <span className="hidden items-center gap-1 rounded-full px-2.5 py-1 text-[10px] sm:inline-flex" style={{ background: secondary, color: fg }}>
              <Globe className="h-3 w-3" /> {academy.city || "En ligne"}
            </span>
          </div>

          <div className="px-5 py-8 text-center sm:py-10">
            <p className="text-[10px] font-semibold uppercase tracking-[0.24em]" style={{ color: primary }}>
              {academy.sector || "Académie"}
            </p>
            <h1 className="mx-auto mt-3 max-w-[420px] text-[24px] font-semibold leading-tight sm:text-[30px]" style={{ fontFamily: academy.heading_font || "inherit" }}>
              {academy.tagline || name}
            </h1>
            {academy.description && (
              <p className="mx-auto mt-3 max-w-[380px] text-[12px] leading-relaxed opacity-75">{academy.description}</p>
            )}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
              <span className="rounded-full px-4 py-2 text-[11.5px] font-semibold" style={{ background: primary, color: bg }}>
                Découvrir les formations
              </span>
              <span className="rounded-full border px-4 py-2 text-[11.5px]" style={{ borderColor: accent, color: accent }}>
                {academy.ai_assistant_name ? `Parler à ${academy.ai_assistant_name}` : "Nous contacter"}
              </span>
            </div>
          </div>

          {academy.coach_name && (
            <div className="mx-4 mb-4 flex items-center gap-3 rounded-xl p-4" style={{ background: secondary }}>
              {academy.coach_photo_url && (
                <img src={academy.coach_photo_url} alt="" className="h-14 w-14 shrink-0 rounded-full object-cover" />
              )}
              <div className="min-w-0 text-left">
                <p className="text-[12.5px] font-semibold" style={{ fontFamily: academy.heading_font || "inherit" }}>
                  {academy.coach_name}
                </p>
                {academy.coach_biography && (
                  <p className="mt-1 line-clamp-2 text-[10.5px] leading-relaxed opacity-70">{academy.coach_biography}</p>
                )}
              </div>
            </div>
          )}

          <div className="px-4 pb-6">
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.18em]" style={{ color: primary }}>
              Formations
            </p>
            {courses.length > 0 ? (
              <div className={cn("grid gap-2", device === "mobile" ? "grid-cols-1" : "grid-cols-2")}>
                {courses.slice(0, 4).map((c) => (
                  <div key={c.id} className="rounded-xl p-3 text-left" style={{ background: secondary }}>
                    <p className="line-clamp-1 text-[11.5px] font-semibold">{c.title}</p>
                    <p className="mt-1 line-clamp-2 text-[10px] opacity-65">{c.description}</p>
                    <p className="mt-2 text-[10.5px] font-semibold" style={{ color: primary }}>
                      {c.price_fcfa ? fcfa(c.price_fcfa) : "Gratuit"}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl p-4 text-center text-[10.5px] opacity-60" style={{ background: secondary }}>
                Aucune formation publiée pour le moment.
              </div>
            )}

            {events.length > 0 && (
              <>
                <p className="mb-2 mt-4 text-[10px] font-semibold uppercase tracking-[0.18em]" style={{ color: primary }}>
                  Prochains rendez-vous
                </p>
                <div className="space-y-2">
                  {events.slice(0, 2).map((e) => (
                    <div key={e.id} className="flex items-center justify-between rounded-xl px-3 py-2 text-left text-[10.5px]" style={{ background: secondary }}>
                      <span className="line-clamp-1 font-medium">{e.title}</span>
                      <span className="ml-2 shrink-0 opacity-65">{String(e.date ?? "").slice(0, 10)}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
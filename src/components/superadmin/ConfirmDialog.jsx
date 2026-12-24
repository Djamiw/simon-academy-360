import { cn } from "@/lib/utils";

// Boîte de confirmation utilisée avant toute action sensible (suspension, archivage).
export default function ConfirmDialog({ open, title, message, confirmLabel = "Confirmer", danger = true, busy, onCancel, onConfirm }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4">
      <div className="sa-card w-full max-w-sm p-6">
        <h3 className="font-heading text-[17px] font-semibold">{title}</h3>
        <p className="mt-2 text-[12.5px] leading-relaxed text-[var(--sa-muted)]">{message}</p>
        <div className="mt-5 flex justify-end gap-2">
          <button onClick={onCancel} className="sa-btn sa-btn-ghost" disabled={busy}>Annuler</button>
          <button disabled={busy} onClick={onConfirm} className={cn("sa-btn", danger ? "sa-btn-danger" : "sa-btn-primary")}>
            {busy ? "Traitement…" : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
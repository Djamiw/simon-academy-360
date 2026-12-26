import { TRANSFORM_STATUS } from "@/lib/transformationShared";
import { cn } from "@/lib/utils";

export default function StatusBadge({ status, error }) {
  const meta = TRANSFORM_STATUS[status] ?? TRANSFORM_STATUS["importé"];
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <span className={cn("rounded-full border px-2.5 py-1 text-[10.5px] font-semibold", meta.tone)}>
        {meta.label}
      </span>
      {error ? (
        <span className="rounded-full border border-red-400/40 bg-red-400/10 px-2.5 py-1 text-[10.5px] font-semibold text-red-300">
          Échec du traitement
        </span>
      ) : null}
    </span>
  );
}
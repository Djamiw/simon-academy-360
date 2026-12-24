export default function SectionHeading({ eyebrow, title, accent, description, action }) {
  return (
    <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
      <div className="max-w-2xl">
        {eyebrow && (
          <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.34em] text-academy-accent/80">
            {eyebrow}
          </p>
        )}
        <h2 className="text-balance font-display text-3xl leading-[1.1] text-academy-fg sm:text-4xl md:text-[2.75rem]">
          {title} {accent && <span className="italic text-academy-accent">{accent}</span>}
        </h2>
        {description && (
          <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-academy-muted/70">{description}</p>
        )}
      </div>
      {action}
    </div>
  );
}
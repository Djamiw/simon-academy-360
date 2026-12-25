import { cn } from "@/lib/utils";

export function Field({ label, hint, children, className }) {
  return (
    <div className={className}>
      {label && (
        <label className="mb-1.5 block text-[10.5px] font-semibold uppercase tracking-[0.16em] text-gold/70">
          {label}
        </label>
      )}
      {children}
      {hint && <p className="mt-1.5 text-[11px] leading-relaxed text-mist/40">{hint}</p>}
    </div>
  );
}

const inputCls =
  "w-full rounded-xl border border-white/10 bg-forest-900/70 px-3.5 py-2.5 text-[13px] text-ivory placeholder:text-mist/30 outline-none transition-colors focus:border-gold/50";

export function TInput({ label, value, onChange, hint, className, ...rest }) {
  return (
    <Field label={label} hint={hint} className={className}>
      <input value={value ?? ""} onChange={(e) => onChange(e.target.value)} className={inputCls} {...rest} />
    </Field>
  );
}

export function TArea({ label, value, onChange, hint, rows = 4, className, ...rest }) {
  return (
    <Field label={label} hint={hint} className={className}>
      <textarea
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
        rows={rows}
        className={cn(inputCls, "resize-y leading-relaxed")}
        {...rest}
      />
    </Field>
  );
}

export function TSelect({ label, value, onChange, options, hint, className }) {
  return (
    <Field label={label} hint={hint} className={className}>
      <select value={value ?? ""} onChange={(e) => onChange(e.target.value)} className={inputCls}>
        {options.map((o) => (
          <option key={o.value} value={o.value} className="bg-forest-900">
            {o.label}
          </option>
        ))}
      </select>
    </Field>
  );
}

// Liste saisie une valeur par ligne.
export function LinesField({ label, value, onChange, hint, rows = 3, placeholder }) {
  return (
    <Field label={label} hint={hint || "Une valeur par ligne."}>
      <textarea
        value={(value ?? []).join("\n")}
        onChange={(e) => onChange(e.target.value.split("\n").map((v) => v.trim()).filter(Boolean))}
        rows={rows}
        placeholder={placeholder}
        className={cn(inputCls, "resize-y leading-relaxed")}
      />
    </Field>
  );
}

export function Toggle({ label, checked, onChange, hint }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className="flex w-full items-start gap-3 rounded-xl border border-white/10 bg-forest-900/60 px-4 py-3 text-left transition-colors hover:border-gold/30"
    >
      <span
        className={cn(
          "mt-0.5 flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors",
          checked ? "bg-gold" : "bg-white/15"
        )}
      >
        <span
          className={cn(
            "h-4 w-4 rounded-full bg-forest-950 transition-transform",
            checked && "translate-x-4"
          )}
        />
      </span>
      <span className="min-w-0">
        <span className="block text-[13px] font-medium text-ivory">{label}</span>
        {hint && <span className="mt-0.5 block text-[11px] leading-relaxed text-mist/45">{hint}</span>}
      </span>
    </button>
  );
}

export { inputCls };
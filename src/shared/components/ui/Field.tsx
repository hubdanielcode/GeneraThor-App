const inputClassName =
  "w-full rounded-lg border border-line bg-[#1a1a1a] px-4 py-3 text-sm text-ink placeholder:text-muted/70 transition-colors hover:border-muted/60 focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/15";
const buttonClassName =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-accent px-5 py-3 text-sm font-semibold text-accent-ink transition-colors hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60";
const ghostButtonClassName =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-line bg-surface px-5 py-3 text-sm font-semibold text-ink transition-colors hover:border-muted/60 disabled:cursor-not-allowed disabled:opacity-60";

/* - Campo de formulário - */

const Field = ({
  label,
  name,
  type = "text",
  autoComplete,
  placeholder,
  hint,
}: {
  label: string;
  name: string;
  type?: string;
  autoComplete?: string;
  placeholder?: string;
  hint?: string;
}) => (
  <label className="flex flex-col gap-3">
    <span className="text-sm font-medium">{label}</span>

    <input
      className={inputClassName}
      name={name}
      type={type}
      autoComplete={autoComplete}
      placeholder={placeholder}
      required
    />

    {hint && <span className="block pt-0.5 text-xs leading-relaxed text-muted">{hint}</span>}
  </label>
);

export { Field, inputClassName, buttonClassName, ghostButtonClassName };

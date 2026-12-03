/* - Etiqueta de status - */

const Chip = ({ tone, children }: { tone: "ok" | "warn" | "neutral"; children: React.ReactNode }) => {
  const toneClassesByTone = {
    ok: "bg-ok/12 text-ok",
    warn: "bg-warn/12 text-warn",
    neutral: "bg-muted/12 text-muted",
  };

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${toneClassesByTone[tone]}`}>
      <span className="size-1.5 rounded-full bg-current" />
      {children}
    </span>
  );
};

export { Chip };

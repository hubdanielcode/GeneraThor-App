/* - Régua das 24 horas - */

// A régua ainda é visual e sem dados reais porque o motor de simulação não foi ligado.
const DayRail = () => (
  <div className="space-y-2">
    <div
      className="flex h-12 items-end gap-1"
      role="img"
      aria-label="Atividade por hora, ainda sem dados"
    >
      {Array.from({ length: 24 }, (_, hourIndex) => (
        <span
          key={hourIndex}
          className="h-3 flex-1 rounded-full bg-muted/25"
        />
      ))}
    </div>

    <div className="flex justify-between text-xs text-muted">
      <span>0h</span>
      <span>6h</span>
      <span>12h</span>
      <span>18h</span>
      <span>24h</span>
    </div>
  </div>
);

export { DayRail };

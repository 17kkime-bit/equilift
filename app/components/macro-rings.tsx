type Ring = { label: string; eaten: number; target: number; unit: string; color: string };

function RingView({ label, eaten, target, unit, color }: Ring) {
  const r = 40;
  const circumference = 2 * Math.PI * r;
  const pct = target > 0 ? Math.min(1, eaten / target) : 0;
  const left = Math.round(target - eaten);
  return (
    <div>
      <div className="ring">
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r={r} fill="none" stroke="var(--track)" strokeWidth="10" />
          <circle
            cx="50"
            cy="50"
            r={r}
            fill="none"
            stroke={color}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - pct)}
          />
        </svg>
        <div className="ring-center">
          {Math.round(eaten)}
          <small>/ {target}{unit}</small>
        </div>
      </div>
      <div className="ring-label">{label}</div>
      <div className="ring-sub">{left >= 0 ? `${left}${unit} left` : `${-left}${unit} over`}</div>
    </div>
  );
}

export type Totals = { calories: number; protein: number; carbs: number; fat: number };

export function MacroRings({ eaten, targets }: { eaten: Totals; targets: Totals }) {
  return (
    <div className="rings" role="img" aria-label={
      `Calories ${Math.round(eaten.calories)} of ${targets.calories}, protein ${Math.round(eaten.protein)} of ${targets.protein} grams, ` +
      `carbs ${Math.round(eaten.carbs)} of ${targets.carbs} grams, fat ${Math.round(eaten.fat)} of ${targets.fat} grams`
    }>
      <RingView label="Calories" eaten={eaten.calories} target={targets.calories} unit="" color="var(--accent)" />
      <RingView label="Protein" eaten={eaten.protein} target={targets.protein} unit="g" color="var(--protein)" />
      <RingView label="Carbs" eaten={eaten.carbs} target={targets.carbs} unit="g" color="var(--carbs)" />
      <RingView label="Fat" eaten={eaten.fat} target={targets.fat} unit="g" color="var(--fat)" />
    </div>
  );
}

export function sumTotals(rows: { calories: number; protein_g: number; carbs_g: number; fat_g: number }[]): Totals {
  return rows.reduce(
    (t, r) => ({
      calories: t.calories + Number(r.calories),
      protein: t.protein + Number(r.protein_g),
      carbs: t.carbs + Number(r.carbs_g),
      fat: t.fat + Number(r.fat_g),
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 },
  );
}

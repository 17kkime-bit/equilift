// What each cardio activity asks for, and how a logged entry reads back.

export type CardioField = "distance" | "speed" | "incline" | "level";
export type CardioSpec = {
  fields: CardioField[];
  /** Unit for distance: miles, or yards for swimming. */
  unit: "mi" | "yd";
  /** Shows Flat / Incline buttons (incline 0% = flat). */
  inclineToggle?: boolean;
};
export type CardioValues = {
  minutes: number;
  distance?: number | null;
  speed_mph?: number | null;
  incline_pct?: number | null;
  level?: number | null;
};

const SPECS: Record<string, CardioSpec> = {
  running: { fields: ["distance"], unit: "mi" },
  "treadmill walk": { fields: ["speed", "incline"], unit: "mi", inclineToggle: true },
  "stair stepper": { fields: ["level"], unit: "mi" },
  swim: { fields: ["distance"], unit: "yd" },
  bike: { fields: ["distance"], unit: "mi" },
};

/** Custom cardio exercises ask for time and distance in miles. */
export function cardioSpec(name: string | undefined): CardioSpec {
  return SPECS[(name ?? "").trim().toLowerCase()] ?? { fields: ["distance"], unit: "mi" };
}

const num = (n: number, digits = 1) => Number(n.toFixed(digits)).toLocaleString();

/** e.g. "30 min · 3.1 mi · 9:41 /mi" or "25 min · 3.2 mph · 12% incline". */
export function formatCardio(name: string | undefined, v: CardioValues): string {
  const spec = cardioSpec(name);
  const parts = [`${num(v.minutes)} min`];
  if (v.distance) {
    parts.push(spec.unit === "yd" ? `${num(v.distance, 0)} yd` : `${num(v.distance, 2)} mi`);
    if (spec.unit === "mi" && v.minutes > 0) {
      const lower = (name ?? "").toLowerCase();
      if (lower === "bike") {
        parts.push(`${num(v.distance / (v.minutes / 60))} mph`);
      } else {
        const pace = v.minutes / v.distance; // minutes per mile
        const m = Math.floor(pace);
        const s = Math.round((pace - m) * 60);
        parts.push(`${s === 60 ? m + 1 : m}:${String(s === 60 ? 0 : s).padStart(2, "0")} /mi`);
      }
    }
  }
  if (v.speed_mph) parts.push(`${num(v.speed_mph)} mph`);
  if (spec.fields.includes("incline")) parts.push(v.incline_pct ? `${num(v.incline_pct)}% incline` : "flat");
  if (v.level) parts.push(`level ${v.level}`);
  return parts.join(" · ");
}

import { formatDay } from "@/lib/dates";

export type Point = { date: string; value: number; pr: boolean };

/** Simple SVG line chart of estimated 1RM over time. */
export function ProgressChart({ points }: { points: Point[] }) {
  if (points.length === 0) return <p className="muted">No sets logged for this exercise yet.</p>;

  const W = 600, H = 220, padL = 44, padR = 14, padT = 14, padB = 30;
  const values = points.map((p) => p.value);
  let min = Math.min(...values);
  let max = Math.max(...values);
  if (max - min < 10) { min -= 5; max += 5; }
  const step = Math.max(5, Math.ceil((max - min) / 4 / 5) * 5);
  const lo = Math.floor(min / step) * step;
  const hi = Math.ceil(max / step) * step;
  const x = (i: number) => (points.length === 1 ? (padL + W - padR) / 2 : padL + (i * (W - padL - padR)) / (points.length - 1));
  const y = (v: number) => padT + ((hi - v) * (H - padT - padB)) / (hi - lo || 1);
  const ticks: number[] = [];
  for (let v = lo; v <= hi; v += step) ticks.push(v);
  const labelEvery = Math.ceil(points.length / 6);

  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img"
      aria-label={`Estimated one-rep max from ${points[0].value} to ${points.at(-1)!.value} pounds over ${points.length} workouts`}>
      {ticks.map((t) => (
        <g key={t}>
          <line className="grid" x1={padL} x2={W - padR} y1={y(t)} y2={y(t)} />
          <text x={padL - 6} y={y(t) + 4} textAnchor="end">{t}</text>
        </g>
      ))}
      <polyline className="line" points={points.map((p, i) => `${x(i)},${y(p.value)}`).join(" ")} />
      {points.map((p, i) => (
        <g key={i}>
          <circle className={`dot${p.pr ? " pr" : ""}`} cx={x(i)} cy={y(p.value)} r={p.pr ? 5.5 : 4}>
            <title>{`${formatDay(p.date)}: ${p.value} lb${p.pr ? " (PR)" : ""}`}</title>
          </circle>
          {(i % labelEvery === 0 || i === points.length - 1) && (
            <text x={x(i)} y={H - 8} textAnchor={points.length > 1 && i === points.length - 1 ? "end" : i === 0 && points.length > 1 ? "start" : "middle"}>{formatDay(p.date).split(", ")[1]}</text>
          )}
        </g>
      ))}
    </svg>
  );
}

import type { Targets } from "./fitness";

export type DayFood = { calories: number; protein: number };
export type Insight = { icon: string; text: string };

export type WeekData = {
  targets: Targets | null;
  /** YYYY-MM-DD dates with a workout in the last 7 days. */
  trainingDays: Set<string>;
  /** Food totals per day (only days with food logged) in the last 7 days. */
  foodByDay: Map<string, DayFood>;
  meditation: { done_on: string; minutes: number; stress_before: number; stress_after: number }[];
  workoutsThisWeek: number;
  workoutsLastWeek: number;
  volumeThisWeek: number;
  volumeLastWeek: number;
};

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** Turns a week of numbers into short insight messages using simple rules. */
export function buildInsights(d: WeekData): Insight[] {
  const out: Insight[] = [];

  // 1. Protein on training days.
  if (d.targets) {
    const loggedTraining = [...d.trainingDays].filter((day) => d.foodByDay.has(day));
    if (loggedTraining.length > 0) {
      const low = loggedTraining.filter((day) => d.foodByDay.get(day)!.protein < d.targets!.protein * 0.9).length;
      out.push(
        low === 0
          ? { icon: "💪", text: `You hit your protein target on all ${plural(loggedTraining.length, "training day")} you logged food this week.` }
          : {
              icon: "🥩",
              text: `Your protein was below target on ${low} of ${plural(loggedTraining.length, "training day")} this week. More protein helps your muscles recover.`,
            },
      );
    }
  }

  // 2. Stress change after meditating.
  if (d.meditation.length > 0) {
    const avg = d.meditation.reduce((s, m) => s + (m.stress_before - m.stress_after), 0) / d.meditation.length;
    out.push(
      avg > 0
        ? { icon: "🧘", text: `Your stress rating dropped an average of ${avg.toFixed(1)} points after meditating this week.` }
        : { icon: "🧘", text: `You meditated ${plural(d.meditation.length, "time")} this week. Try a longer session if stress is not dropping.` },
    );
  }

  // 3. Training compared with last week.
  if (d.workoutsThisWeek > 0 || d.workoutsLastWeek > 0) {
    if (d.volumeLastWeek > 0 && d.volumeThisWeek > 0) {
      const pct = Math.round(((d.volumeThisWeek - d.volumeLastWeek) / d.volumeLastWeek) * 100);
      out.push({
        icon: pct >= 0 ? "📈" : "📉",
        text: `${plural(d.workoutsThisWeek, "workout")} this week. Training volume is ${pct >= 0 ? "up" : "down"} ${Math.abs(pct)}% from last week.`,
      });
    } else if (d.workoutsThisWeek > 0) {
      out.push({ icon: "🏋️", text: `${plural(d.workoutsThisWeek, "workout")} logged this week. Keep it going!` });
    } else {
      out.push({ icon: "⏰", text: `No workouts yet this week (you did ${d.workoutsLastWeek} last week). Time to get back in the gym.` });
    }
  }

  // 4. Calories against target.
  if (d.targets && d.foodByDay.size > 0) {
    const avg = [...d.foodByDay.values()].reduce((s, f) => s + f.calories, 0) / d.foodByDay.size;
    const diff = Math.round(avg - d.targets.calories);
    out.push({
      icon: "🍽️",
      text:
        Math.abs(diff) <= d.targets.calories * 0.1
          ? `You averaged ${Math.round(avg)} calories on days you logged, right on target.`
          : `You averaged ${Math.round(avg)} calories on days you logged, ${Math.abs(diff)} ${diff > 0 ? "over" : "under"} your target.`,
    });
  }

  // 5. Recovery: training days with a meditation.
  const recovered = [...d.trainingDays].filter((day) => d.meditation.some((m) => m.done_on === day)).length;
  if (d.trainingDays.size >= 2 && recovered === 0) {
    out.push({ icon: "🌙", text: "None of your training days included a meditation. Try a 5-minute recovery session after your next workout." });
  }

  if (out.length === 0) {
    out.push({ icon: "👋", text: "Log a workout, a meal, and a meditation this week to unlock personal insights." });
  }
  return out.slice(0, 3);
}

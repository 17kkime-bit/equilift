export type Sex = "male" | "female";
export type Activity = "sedentary" | "light" | "moderate" | "active" | "very_active";
export type Goal = "lose" | "maintain" | "gain";

export const ACTIVITY_LABELS: Record<Activity, string> = {
  sedentary: "Sedentary (little exercise)",
  light: "Light (1–3 days a week)",
  moderate: "Moderate (3–5 days a week)",
  active: "Active (6–7 days a week)",
  very_active: "Very active (hard training or physical job)",
};

const ACTIVITY_FACTORS: Record<Activity, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

export const GOAL_LABELS: Record<Goal, string> = {
  lose: "Lose fat",
  maintain: "Maintain",
  gain: "Build muscle",
};

const GOAL_CALORIE_CHANGE: Record<Goal, number> = { lose: -500, maintain: 0, gain: 300 };

export type BodyStats = {
  age: number;
  sex: Sex;
  heightIn: number;
  weightLb: number;
  activity: Activity;
  goal: Goal;
};

export type Targets = { calories: number; protein: number; carbs: number; fat: number };

/**
 * Daily targets from the Mifflin-St Jeor equation:
 *   BMR = 10 x kg + 6.25 x cm - 5 x age + 5 (male) or - 161 (female)
 * BMR x activity factor = maintenance calories, then adjusted for the goal.
 * Protein: 0.8 g per lb of body weight (1 g per lb when losing fat).
 * Fat: 25% of calories. Carbohydrates: whatever calories are left.
 */
export function calculateTargets(s: BodyStats): Targets {
  const kg = s.weightLb * 0.453592;
  const cm = s.heightIn * 2.54;
  const bmr = 10 * kg + 6.25 * cm - 5 * s.age + (s.sex === "male" ? 5 : -161);
  const floor = s.sex === "male" ? 1500 : 1200;
  const calories = Math.max(floor, Math.round(bmr * ACTIVITY_FACTORS[s.activity] + GOAL_CALORIE_CHANGE[s.goal]));

  const protein = Math.round(s.weightLb * (s.goal === "lose" ? 1.0 : 0.8));
  const fat = Math.round((calories * 0.25) / 9);
  const carbs = Math.max(0, Math.round((calories - protein * 4 - fat * 9) / 4));
  return { calories, protein, carbs, fat };
}

/** Estimated one-rep max (Epley): weight x (1 + reps / 30). */
export function epley(weightLb: number, reps: number): number {
  if (reps <= 1) return weightLb;
  return Math.round(weightLb * (1 + reps / 30) * 10) / 10;
}

export const MEDITATION_TYPES = {
  breathing: "Breathing",
  body_scan: "Body scan",
  recovery: "Post-workout recovery",
  sleep: "Sleep wind-down",
} as const;
export type MeditationType = keyof typeof MEDITATION_TYPES;

/** Consecutive days with a meditation, counting back from today (or yesterday if none yet today). */
export function streakDays(days: Set<string>, today: string, addDays: (d: string, n: number) => string): number {
  let day = days.has(today) ? today : addDays(today, -1);
  let streak = 0;
  while (days.has(day)) {
    streak++;
    day = addDays(day, -1);
  }
  return streak;
}

import type { SupabaseClient } from "@supabase/supabase-js";

export type Exercise = { id: string; name: string; muscle_group: string; user_id: string | null };
export type SetRow = {
  id: string;
  workout_id: string;
  exercise_id: string;
  set_number: number;
  reps: number;
  weight_lb: number;
  est_1rm: number;
};
export type Workout = { id: string; performed_on: string; notes: string | null; created_at: string; sets: SetRow[] };

export type History = {
  exercises: Map<string, Exercise>;
  /** Oldest first. */
  workouts: Workout[];
  /** Keys "workoutId:exerciseId" where that workout beat the previous best estimated 1RM. */
  prs: Set<string>;
};

export async function loadExercises(supabase: SupabaseClient): Promise<Exercise[]> {
  const { data } = await supabase.from("exercises").select("id, name, muscle_group, user_id").order("name");
  return (data ?? []) as Exercise[];
}

/** Loads every workout and set for the logged-in user and works out which ones were PRs. */
export async function loadHistory(supabase: SupabaseClient): Promise<History> {
  const [exercises, w, s] = await Promise.all([
    loadExercises(supabase),
    supabase.from("workouts").select("id, performed_on, notes, created_at").order("performed_on").order("created_at"),
    supabase.from("workout_sets").select("id, workout_id, exercise_id, set_number, reps, weight_lb, est_1rm").order("set_number").limit(5000),
  ]);

  const byWorkout = new Map<string, SetRow[]>();
  for (const raw of (s.data ?? []) as SetRow[]) {
    const row = { ...raw, reps: Number(raw.reps), weight_lb: Number(raw.weight_lb), est_1rm: Number(raw.est_1rm) };
    const list = byWorkout.get(row.workout_id) ?? [];
    list.push(row);
    byWorkout.set(row.workout_id, list);
  }
  const workouts: Workout[] = ((w.data ?? []) as Omit<Workout, "sets">[]).map((wk) => ({
    ...wk,
    sets: byWorkout.get(wk.id) ?? [],
  }));

  const best = new Map<string, number>();
  const prs = new Set<string>();
  for (const wk of workouts) {
    for (const [exerciseId, top] of bestPerExercise(wk.sets)) {
      const previous = best.get(exerciseId);
      if (previous !== undefined && top > previous) prs.add(`${wk.id}:${exerciseId}`);
      if (previous === undefined || top > previous) best.set(exerciseId, top);
    }
  }

  return { exercises: new Map(exercises.map((e) => [e.id, e])), workouts, prs };
}

/** Highest estimated 1RM for each exercise in a list of sets. */
export function bestPerExercise(sets: SetRow[]): Map<string, number> {
  const best = new Map<string, number>();
  for (const set of sets) {
    best.set(set.exercise_id, Math.max(best.get(set.exercise_id) ?? 0, set.est_1rm));
  }
  return best;
}

/** Exercise ids in the order they first appear in a workout. */
export function exerciseOrder(sets: SetRow[]): string[] {
  return [...new Set(sets.map((s) => s.exercise_id))];
}

export function volume(sets: SetRow[]): number {
  return sets.reduce((sum, s) => sum + s.reps * s.weight_lb, 0);
}

export type TemplateExercise = { exercise_id: string; sets: { reps: number; weight: number }[] };
export type Template = { id: string; name: string; exercises: TemplateExercise[]; updated_at: string };

/** The user's saved workouts, most recently used first. Returns [] if the table isn't set up yet. */
export async function loadTemplates(supabase: SupabaseClient): Promise<Template[]> {
  const { data, error } = await supabase
    .from("workout_templates")
    .select("id, name, exercises, updated_at")
    .order("updated_at", { ascending: false });
  if (error) return [];
  return (data ?? []) as Template[];
}

// Exercises usually done with a dumbbell in each hand, even though "dumbbell" isn't in the name.
const DUMBBELL_BY_DEFAULT = new Set(["lateral raise", "hammer curl"]);

/** True when the weight should be entered per dumbbell (one hand), not the total. */
export function isDumbbell(name: string | undefined): boolean {
  if (!name) return false;
  const n = name.toLowerCase();
  return /\bdumb+ell|\bdb\b/.test(n) || DUMBBELL_BY_DEFAULT.has(n);
}

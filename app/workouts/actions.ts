"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isISODate } from "@/lib/dates";

type Payload = {
  performed_on: string;
  notes: string;
  exercises: { exercise_id: string; sets: { reps: number; weight: number }[] }[];
};

export type SaveState = { error?: string };

export async function saveWorkout(_prev: SaveState, formData: FormData): Promise<SaveState> {
  let payload: Payload;
  try {
    payload = JSON.parse(String(formData.get("payload")));
  } catch {
    return { error: "Something went wrong reading the workout. Try again." };
  }
  if (!isISODate(payload.performed_on)) return { error: "Pick a date for the workout." };

  const rows: { exercise_id: string; set_number: number; reps: number; weight_lb: number }[] = [];
  for (const ex of payload.exercises) {
    let n = 0;
    for (const s of ex.sets) {
      const reps = Math.round(Number(s.reps));
      const weight = Number(s.weight);
      if (!reps && !weight) continue; // skip empty rows
      if (!(reps >= 1 && reps <= 100)) return { error: "Reps must be between 1 and 100." };
      if (!(weight >= 0 && weight <= 2000)) return { error: "Weight must be between 0 and 2000 lb." };
      rows.push({ exercise_id: ex.exercise_id, set_number: ++n, reps, weight_lb: Math.round(weight * 10) / 10 });
    }
  }
  if (rows.length === 0) return { error: "Add at least one set with reps and weight." };

  const supabase = await createClient();
  const { data: workout, error } = await supabase
    .from("workouts")
    .insert({ performed_on: payload.performed_on, notes: payload.notes?.trim().slice(0, 500) || null })
    .select("id")
    .single();
  if (error || !workout) return { error: error?.message ?? "Could not save the workout." };

  const { error: setError } = await supabase
    .from("workout_sets")
    .insert(rows.map((r) => ({ ...r, workout_id: workout.id })));
  if (setError) {
    await supabase.from("workouts").delete().eq("id", workout.id);
    return { error: setError.message };
  }

  redirect(`/workouts?saved=${workout.id}`);
}

export async function addExercise(name: string, muscleGroup: string) {
  const clean = name.trim().slice(0, 60);
  if (!clean) return { error: "Enter an exercise name." };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You are logged out." };
  const { data, error } = await supabase
    .from("exercises")
    .insert({ user_id: user.id, name: clean, muscle_group: muscleGroup || "Other" })
    .select("id, name, muscle_group, user_id")
    .single();
  if (error) return { error: error.message };
  return { exercise: data };
}

export async function deleteWorkout(formData: FormData) {
  const id = String(formData.get("id"));
  const supabase = await createClient();
  await supabase.from("workouts").delete().eq("id", id);
  refresh();
}

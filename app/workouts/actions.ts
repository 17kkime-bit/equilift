"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isISODate } from "@/lib/dates";
import type { TemplateCardio, TemplateExercise } from "@/lib/workouts";

type CardioInsert = { exercise_id: string } & Required<TemplateCardio>;

/** Checks one cardio entry. Returns the clean numbers, or an error message. */
function readCardio(c: { minutes: string; distance: string; speed_mph: string; incline_pct: string; level: string }) {
  const opt = (v: string) => (v === "" || v === undefined || v === null ? null : Number(v));
  const minutes = Number(c.minutes);
  const distance = opt(c.distance);
  const speed = opt(c.speed_mph);
  const incline = opt(c.incline_pct);
  const level = opt(c.level);
  if (!(minutes > 0 && minutes <= 600)) return "Enter how many minutes of cardio you did (1–600).";
  if (distance !== null && !(distance >= 0 && distance <= 100000)) return "Distance doesn't look right.";
  if (speed !== null && !(speed >= 0 && speed <= 30)) return "Speed must be between 0 and 30 mph.";
  if (incline !== null && !(incline >= 0 && incline <= 40)) return "Incline must be between 0 and 40%.";
  if (level !== null && !(Number.isInteger(level) && level >= 1 && level <= 30)) return "Level must be a whole number from 1 to 30.";
  return {
    minutes: Math.round(minutes * 10) / 10,
    distance: distance === null ? null : Math.round(distance * 100) / 100,
    speed_mph: speed === null ? null : Math.round(speed * 10) / 10,
    incline_pct: incline === null ? null : Math.round(incline * 10) / 10,
    level,
  };
}

type Payload = {
  performed_on: string;
  notes: string;
  exercises: {
    exercise_id: string;
    sets: { reps: number; weight: number }[];
    cardio?: { minutes: string; distance: string; speed_mph: string; incline_pct: string; level: string };
  }[];
  /** When set, also save these exercises and numbers as a reusable workout with this name. */
  template_name?: string;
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
  const cardioRows: CardioInsert[] = [];
  for (const ex of payload.exercises) {
    if (ex.cardio) {
      const result = readCardio(ex.cardio);
      if (typeof result === "string") return { error: result };
      cardioRows.push({ exercise_id: ex.exercise_id, ...result });
      continue;
    }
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
  if (rows.length === 0 && cardioRows.length === 0) return { error: "Add at least one set or cardio entry." };

  const supabase = await createClient();
  const { data: workout, error } = await supabase
    .from("workouts")
    .insert({ performed_on: payload.performed_on, notes: payload.notes?.trim().slice(0, 500) || null })
    .select("id")
    .single();
  if (error || !workout) return { error: error?.message ?? "Could not save the workout." };

  const { error: setError } = rows.length
    ? await supabase.from("workout_sets").insert(rows.map((r) => ({ ...r, workout_id: workout.id })))
    : { error: null };
  const { error: cardioError } =
    !setError && cardioRows.length
      ? await supabase.from("cardio_entries").insert(cardioRows.map((r) => ({ ...r, workout_id: workout.id })))
      : { error: null };
  if (setError || cardioError) {
    await supabase.from("workouts").delete().eq("id", workout.id);
    return { error: (setError ?? cardioError)!.message };
  }

  let templateNote = "";
  const templateName = payload.template_name?.trim().slice(0, 40);
  if (templateName) {
    // Keep the exercises in the order they were logged: strength with its sets, cardio with its entry.
    const exercises: TemplateExercise[] = [];
    let cardioIndex = 0;
    for (const ex of payload.exercises) {
      if (ex.cardio) {
        const { exercise_id, ...entry } = cardioRows[cardioIndex++];
        exercises.push({ exercise_id, sets: [], cardio: entry });
        continue;
      }
      if (exercises.some((e) => e.exercise_id === ex.exercise_id && !e.cardio)) continue;
      const sets = rows.filter((r) => r.exercise_id === ex.exercise_id).map((r) => ({ reps: r.reps, weight: r.weight_lb }));
      if (sets.length) exercises.push({ exercise_id: ex.exercise_id, sets });
    }
    const err = await upsertTemplate(templateName, exercises);
    templateNote = err ? `&template_error=1` : `&template=${encodeURIComponent(templateName)}`;
  }

  redirect(`/workouts?saved=${workout.id}${templateNote}`);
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
    .insert({
      user_id: user.id,
      name: clean,
      muscle_group: muscleGroup || "Other",
      kind: muscleGroup === "Cardio" ? "cardio" : "strength",
    })
    .select("id, name, muscle_group, user_id, kind")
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

/** Saves a workout template, replacing one with the same name. Returns an error message or null. */
async function upsertTemplate(name: string, exercises: TemplateExercise[]): Promise<string | null> {
  const supabase = await createClient();
  const { data: existing } = await supabase.from("workout_templates").select("id, name");
  const match = (existing ?? []).find((t) => t.name.toLowerCase() === name.toLowerCase());
  const { error } = match
    ? await supabase
        .from("workout_templates")
        .update({ name, exercises, updated_at: new Date().toISOString() })
        .eq("id", match.id)
    : await supabase.from("workout_templates").insert({ name, exercises });
  return error ? error.message : null;
}

export async function deleteTemplate(formData: FormData) {
  const id = String(formData.get("id"));
  const supabase = await createClient();
  await supabase.from("workout_templates").delete().eq("id", id);
  refresh();
}

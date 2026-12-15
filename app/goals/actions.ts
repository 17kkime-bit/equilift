"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { calculateTargets, type Activity, type Goal, type Sex } from "@/lib/fitness";

export type GoalsState = { error?: string };

const ACTIVITIES: Activity[] = ["sedentary", "light", "moderate", "active", "very_active"];
const GOALS: Goal[] = ["lose", "maintain", "gain"];

export async function saveGoals(_prev: GoalsState, formData: FormData): Promise<GoalsState> {
  const age = Number(formData.get("age"));
  const sex = formData.get("sex") as Sex;
  const feet = Number(formData.get("feet"));
  const inches = Number(formData.get("inches") || 0);
  const weightLb = Number(formData.get("weight"));
  const activity = formData.get("activity") as Activity;
  const goal = formData.get("goal") as Goal;
  const heightIn = feet * 12 + inches;

  if (!Number.isInteger(age) || age < 13 || age > 100) return { error: "Enter an age between 13 and 100." };
  if (sex !== "male" && sex !== "female") return { error: "Choose a sex for the calorie formula." };
  if (!(heightIn >= 48 && heightIn <= 96)) return { error: "Enter a height between 4 ft and 8 ft." };
  if (!(weightLb >= 70 && weightLb <= 600)) return { error: "Enter a body weight between 70 and 600 lb." };
  if (!ACTIVITIES.includes(activity)) return { error: "Choose an activity level." };
  if (!GOALS.includes(goal)) return { error: "Choose a goal." };

  const t = calculateTargets({ age, sex, heightIn, weightLb, activity, goal });
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { error } = await supabase.from("profiles").upsert({
    user_id: user.id,
    age,
    sex,
    height_in: heightIn,
    weight_lb: weightLb,
    activity,
    goal,
    calorie_target: t.calories,
    protein_g: t.protein,
    carbs_g: t.carbs,
    fat_g: t.fat,
    updated_at: new Date().toISOString(),
  });
  if (error) return { error: error.message };

  redirect("/?goals=saved");
}

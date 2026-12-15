import type { SupabaseClient } from "@supabase/supabase-js";
import type { Targets } from "./fitness";

export type Profile = {
  user_id: string;
  age: number;
  sex: "male" | "female";
  height_in: number;
  weight_lb: number;
  activity: "sedentary" | "light" | "moderate" | "active" | "very_active";
  goal: "lose" | "maintain" | "gain";
  calorie_target: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
};

export async function getProfile(supabase: SupabaseClient): Promise<Profile | null> {
  const { data } = await supabase.from("profiles").select("*").maybeSingle();
  return (data as Profile | null) ?? null;
}

export function profileTargets(p: Profile): Targets {
  return { calories: p.calorie_target, protein: p.protein_g, carbs: p.carbs_g, fat: p.fat_g };
}

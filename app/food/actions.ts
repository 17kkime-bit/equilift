"use server";

import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { todayISO } from "@/lib/dates";
import { searchUsda, type FoodResult } from "@/lib/usda";

const MEALS = ["breakfast", "lunch", "dinner", "snack"];

export async function searchFoods(query: string, brands = false): Promise<{ results?: FoodResult[]; error?: string }> {
  // Normalize so "Bread", "bread " and "bread" share one cache entry.
  const q = query.trim().toLowerCase().replace(/\s+/g, " ").slice(0, 80);
  if (q.length < 2) return { error: "Type at least 2 letters." };
  try {
    return await searchUsda(q, brands);
  } catch (e) {
    console.error("searchFoods failed", e);
    return { error: "Food search failed. Try again in a minute." };
  }
}

export type AddFoodInput = {
  fdcId: number | null;
  name: string;
  grams: number;
  meal: string;
  per100: { calories: number; protein: number; carbs: number; fat: number };
};

const round1 = (n: number) => Math.round(n * 10) / 10;

export async function addFood(input: AddFoodInput): Promise<{ error?: string }> {
  const grams = Number(input.grams);
  if (!(grams > 0 && grams <= 5000)) return { error: "Enter a serving between 1 and 5000 g." };
  if (!MEALS.includes(input.meal)) return { error: "Choose a meal." };
  const p = input.per100;
  const values = [p.calories, p.protein, p.carbs, p.fat].map(Number);
  if (values.some((v) => !(v >= 0 && v <= 1000))) return { error: "That food has invalid nutrient values." };

  const scale = grams / 100;
  const supabase = await createClient();
  const { error } = await supabase.from("food_logs").insert({
    eaten_on: todayISO(),
    meal: input.meal,
    fdc_id: input.fdcId,
    food_name: String(input.name).slice(0, 200),
    grams: round1(grams),
    calories: round1(values[0] * scale),
    protein_g: round1(values[1] * scale),
    carbs_g: round1(values[2] * scale),
    fat_g: round1(values[3] * scale),
  });
  if (error) return { error: error.message };
  refresh();
  return {};
}

export async function deleteFood(formData: FormData) {
  const supabase = await createClient();
  await supabase.from("food_logs").delete().eq("id", String(formData.get("id")));
  refresh();
}

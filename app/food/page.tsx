import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { todayISO } from "@/lib/dates";
import { getProfile, profileTargets } from "@/lib/profile";
import { MacroRings, sumTotals } from "../components/macro-rings";
import { deleteFood } from "./actions";
import { fillTheGap } from "@/lib/suggestions";
import { FoodLogger, type RecentFood } from "./food-logger";

export const metadata: Metadata = { title: "Food · Equilift" };

type FoodLog = {
  id: string;
  eaten_on: string;
  meal: string;
  fdc_id: number | null;
  food_name: string;
  grams: number;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
};

const MEALS = ["breakfast", "lunch", "dinner", "snack"];

export default function FoodPage() {
  return (
    <main>
      <h1>Food</h1>
      <p className="subtitle">Log what you eat today and see how close you are to your targets.</p>
      <Suspense fallback={<p className="hint">Loading today’s food…</p>}>
        <FoodContent />
      </Suspense>
    </main>
  );
}

async function FoodContent() {
  const supabase = await createClient();
  const today = todayISO();
  const [profile, logs] = await Promise.all([
    getProfile(supabase),
    supabase
      .from("food_logs")
      .select("id, eaten_on, meal, fdc_id, food_name, grams, calories, protein_g, carbs_g, fat_g")
      .order("created_at", { ascending: false })
      .limit(200),
  ]);
  const all = (logs.data ?? []) as FoodLog[];
  const todays = all.filter((l) => l.eaten_on === today);

  // Distinct recent foods for one-tap re-logging.
  const seen = new Set<string>();
  const recent: RecentFood[] = [];
  for (const l of all) {
    const key = l.food_name.toLowerCase();
    if (seen.has(key) || Number(l.grams) <= 0) continue;
    seen.add(key);
    const k = 100 / Number(l.grams);
    recent.push({
      fdcId: l.fdc_id,
      name: l.food_name,
      grams: Number(l.grams),
      per100: {
        calories: Number(l.calories) * k,
        protein: Number(l.protein_g) * k,
        carbs: Number(l.carbs_g) * k,
        fat: Number(l.fat_g) * k,
      },
    });
    if (recent.length >= 8) break;
  }

  const eaten = sumTotals(todays);
  const gap = profile ? fillTheGap(eaten, profileTargets(profile)) : null;

  return (
    <>
      <section className="card">
        <h2>Today</h2>
        {profile ? (
          <MacroRings eaten={eaten} targets={profileTargets(profile)} />
        ) : (
          <p className="muted" style={{ margin: 0 }}>
            <Link href="/goals">Set your goals</Link> to get daily calorie and macro targets.
          </p>
        )}
      </section>

      <FoodLogger recent={recent} gap={gap} />

      <section className="card">
        <h2>Today’s log</h2>
        {todays.length === 0 && <p className="muted" style={{ margin: 0 }}>Nothing logged yet today.</p>}
        {MEALS.map((meal) => {
          const items = todays.filter((l) => l.meal === meal).reverse();
          if (items.length === 0) return null;
          const t = sumTotals(items);
          return (
            <div key={meal}>
              <h3 className="meal-title">
                <span style={{ textTransform: "capitalize" }}>{meal}</span> · {Math.round(t.calories)} cal
              </h3>
              <ul className="list">
                {items.map((l) => (
                  <li key={l.id}>
                    <div className="grow">
                      <div className="title">{l.food_name}</div>
                      <div className="meta">
                        {Number(l.grams)} g · {Math.round(l.calories)} cal · P {Math.round(l.protein_g)} · C {Math.round(l.carbs_g)} · F{" "}
                        {Math.round(l.fat_g)}
                      </div>
                    </div>
                    <form action={deleteFood} className="inline">
                      <input type="hidden" name="id" value={l.id} />
                      <button type="submit" className="link small" aria-label={`Delete ${l.food_name}`}>Delete</button>
                    </form>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </section>
    </>
  );
}

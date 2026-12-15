import { COMMON_FOODS, type CommonFood } from "./common-foods";

type Macros = { calories: number; protein: number; carbs: number; fat: number };
export type Macro = "protein" | "carbs" | "fat";

export type Suggestion = {
  food: CommonFood;
  servingIndex: number;
  qty: number;
  grams: number;
  adds: Macros;
};
export type MacroGap = { macro: Macro; remaining: number; foods: Suggestion[] };
export type GapResult = { gaps: MacroGap[]; message: string | null };

// Foods that are mostly one macro, so they close that gap without throwing off the others.
const PICKS: Record<Macro, string[]> = {
  protein: [
    "Chicken breast, cooked, skinless",
    "Whey protein powder",
    "Yogurt, Greek, plain, nonfat",
    "Tuna, canned in water, drained",
    "Egg whites",
    "Cottage cheese, 2%",
    "Turkey breast, deli sliced",
    "Shrimp, cooked",
  ],
  carbs: [
    "Rice, white, cooked",
    "Oats, dry (rolled)",
    "Banana",
    "Sweet potato, baked",
    "Bagel, plain",
    "Pasta, cooked",
    "Rice cake",
  ],
  fat: ["Peanut butter", "Almonds", "Avocado", "Olive oil", "Walnuts", "Cheddar cheese"],
};

// Only suggest when at least this much is left.
const MIN_GAP: Record<Macro, number> = { protein: 15, carbs: 25, fat: 8 };
const QUANTITIES = [1, 1.5, 2];
// Keep each suggestion to a normal portion, not a whole day's worth in one go.
const MAX_CALORIES_PER_ITEM = 400;

/** The portion of one food that covers the most of the gap without overshooting it or the calories left. */
function bestPortion(food: CommonFood, macro: Macro, gap: number, caloriesLeft: number): Suggestion | null {
  let best: Suggestion | null = null;
  food.servings.forEach((s, servingIndex) => {
    for (const qty of QUANTITIES) {
      const grams = s.grams * qty;
      const adds = {
        calories: (food.per100.calories * grams) / 100,
        protein: (food.per100.protein * grams) / 100,
        carbs: (food.per100.carbs * grams) / 100,
        fat: (food.per100.fat * grams) / 100,
      };
      if (adds[macro] > gap * 1.1 || adds.calories > Math.min(caloriesLeft, MAX_CALORIES_PER_ITEM)) continue;
      // Prefer more of the gap covered; on a tie, the simpler (smaller) amount.
      if (!best || adds[macro] > best.adds[macro] + 0.5) best = { food, servingIndex, qty, grams, adds };
    }
  });
  return best;
}

/** Works out which macros are still short today and which foods would help. */
export function fillTheGap(eaten: Macros, targets: Macros): GapResult {
  const caloriesLeft = targets.calories - eaten.calories;
  if (caloriesLeft <= 50) {
    return {
      gaps: [],
      message:
        caloriesLeft < -100
          ? "You're over your calorie target for today."
          : "You've reached your calorie target for today. 🎉",
    };
  }

  const macros: Macro[] = ["protein", "carbs", "fat"];
  const short = macros
    .map((macro) => ({ macro, remaining: targets[macro] - eaten[macro] }))
    .filter((g) => g.remaining >= MIN_GAP[g.macro])
    // Protein first (it matters most for recovery), then the biggest share still missing.
    .sort((a, b) =>
      a.macro === "protein" ? -1 : b.macro === "protein" ? 1 : b.remaining / targets[b.macro] - a.remaining / targets[a.macro],
    );

  if (short.length === 0) return { gaps: [], message: "You're on track with every macro today. Nice work! 💪" };

  const gaps: MacroGap[] = short.map(({ macro, remaining }) => {
    const foods: Suggestion[] = [];
    for (const name of PICKS[macro]) {
      const food = COMMON_FOODS.find((f) => f.name === name);
      const portion = food && bestPortion(food, macro, remaining, caloriesLeft);
      // Skip portions too small to be worth it.
      if (portion && portion.adds[macro] >= Math.min(8, remaining * 0.3)) foods.push(portion);
      if (foods.length === 3) break;
    }
    return { macro, remaining: Math.round(remaining), foods };
  });
  return { gaps: gaps.filter((g) => g.foods.length > 0), message: null };
}

import { cacheLife } from "next/cache";
import type { Serving } from "./common-foods";

// USDA FoodData Central search. Nutrient values in search results are per 100 g.
export type FoodResult = {
  fdcId: number;
  name: string;
  brand: string | null;
  per100: { calories: number; protein: number; carbs: number; fat: number };
  servings: Serving[];
};

type RawNutrient = { nutrientId: number; value?: number; unitName?: string };
type RawMeasure = { disseminationText?: string; gramWeight?: number };
type RawFood = {
  fdcId: number;
  description: string;
  dataType: string;
  brandOwner?: string;
  brandName?: string;
  servingSize?: number;
  servingSizeUnit?: string;
  householdServingFullText?: string;
  foodNutrients?: RawNutrient[];
  foodMeasures?: RawMeasure[];
};

const PROTEIN = 1003, FAT = 1004, CARBS = 1005, ENERGY = 1008, ENERGY_ATWATER = [2047, 2048];
const GENERIC_TYPES = "Survey (FNDDS),Foundation,SR Legacy";

function nutrient(list: RawNutrient[], ...ids: number[]): number | undefined {
  for (const id of ids) {
    const n = list.find((x) => x.nutrientId === id && (id !== ENERGY || x.unitName?.toUpperCase() === "KCAL"));
    if (n && typeof n.value === "number") return n.value;
  }
  return undefined;
}

function titleCase(s: string) {
  return s.toLowerCase().replace(/\b([a-z])/g, (m) => m.toUpperCase());
}

/** Removes USDA filler like ", NFS" (not further specified) and ", NS as to form". */
function cleanName(s: string) {
  return s
    .replace(/,\s*NFS\b/gi, "")
    .replace(/,\s*NS as to [^,]+/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}

function servingsFor(f: RawFood): Serving[] {
  const out: Serving[] = [];
  const seen = new Set<string>();
  const add = (label: string, grams: number) => {
    const key = label.toLowerCase();
    if (grams > 0 && !seen.has(key) && out.length < 6) {
      seen.add(key);
      out.push({ label, grams: Math.round(grams * 10) / 10 });
    }
  };
  if (f.dataType === "Branded") {
    if (f.servingSize && f.servingSizeUnit?.toLowerCase() === "g") {
      add(f.householdServingFullText ? `${f.householdServingFullText.toLowerCase()}` : "1 serving", f.servingSize);
    }
  } else {
    // Everyday servings first; odd ones like "1 cubic inch" or "1 surface inch" last.
    const odd = (t: string) => /inch|crumbs|cubic/i.test(t);
    const measures = [...(f.foodMeasures ?? [])].sort(
      (a, b) => Number(odd(a.disseminationText ?? "")) - Number(odd(b.disseminationText ?? "")),
    );
    for (const m of measures) {
      const text = m.disseminationText?.trim();
      if (!text || /quantity not specified/i.test(text) || !m.gramWeight) continue;
      add(text, m.gramWeight);
    }
  }
  return out;
}

/** Lower score = better match. Prefers names that start with the search and short, plain names. */
function score(name: string, query: string) {
  const n = name.toLowerCase();
  const q = query.toLowerCase().trim();
  const words = q.split(/\s+/);
  const firstPart = n.split(",")[0];
  let s = 0;
  if (!n.startsWith(q)) s += 2;
  if (!words.every((w) => firstPart.includes(w))) s += 2;
  if (!words.every((w) => n.includes(w))) s += 3;
  return s + n.length / 60;
}

/**
 * Searches USDA and returns tidy, de-duplicated results, best matches first.
 * Cached for a day per (query, brands) so repeat searches are instant and
 * don't use up the API's hourly limit. Errors are thrown, so they are never cached.
 */
export async function searchUsda(query: string, brands: boolean): Promise<FoodResult[]> {
  "use cache";
  cacheLife("days");

  const key = process.env.USDA_API_KEY || "DEMO_KEY";
  // Built with encodeURIComponent on purpose: USDA rejects "%28FNDDS%29", and
  // encodeURIComponent leaves the parentheses in "Survey (FNDDS)" as they are.
  const params = {
    api_key: key,
    query,
    pageSize: brands ? "25" : "50",
    dataType: brands ? "Branded" : GENERIC_TYPES,
  };
  const url =
    "https://api.nal.usda.gov/fdc/v1/foods/search?" +
    Object.entries(params)
      .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
      .join("&");

  const res = await fetch(url, { cache: "no-store" });
  if (res.status === 429) throw new Error("The food database is busy (too many searches this hour). Try again later.");
  if (!res.ok) throw new Error(`Food search failed (${res.status}).`);
  const data = (await res.json()) as { foods?: RawFood[] };

  const seen = new Set<string>();
  const results: (FoodResult & { score: number })[] = [];
  for (const f of data.foods ?? []) {
    const list = f.foodNutrients ?? [];
    const calories = nutrient(list, ENERGY, ...ENERGY_ATWATER);
    if (calories === undefined) continue;
    const isBranded = f.dataType === "Branded";
    const name = isBranded ? titleCase(f.description) : cleanName(f.description);
    const brand = isBranded ? titleCase(f.brandName || f.brandOwner || "") || null : null;
    const dedupeKey = `${name}|${brand ?? ""}`.toLowerCase();
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);
    results.push({
      fdcId: f.fdcId,
      name,
      brand,
      per100: {
        calories,
        protein: nutrient(list, PROTEIN) ?? 0,
        carbs: nutrient(list, CARBS) ?? 0,
        fat: nutrient(list, FAT) ?? 0,
      },
      servings: servingsFor(f),
      score: score(name, query),
    });
  }
  return results
    .sort((a, b) => a.score - b.score)
    .slice(0, 15)
    .map(({ score: _score, ...food }) => food);
}

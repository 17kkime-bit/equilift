// USDA FoodData Central search. Nutrient values in search results are per 100 g.
export type FoodResult = {
  fdcId: number;
  name: string;
  brand: string | null;
  per100: { calories: number; protein: number; carbs: number; fat: number };
  servingGrams: number | null;
};

type RawNutrient = { nutrientId: number; value?: number; unitName?: string };
type RawFood = {
  fdcId: number;
  description: string;
  dataType: string;
  brandOwner?: string;
  brandName?: string;
  servingSize?: number;
  servingSizeUnit?: string;
  foodNutrients?: RawNutrient[];
};

const PROTEIN = 1003, FAT = 1004, CARBS = 1005, ENERGY = 1008, ENERGY_ATWATER = [2047, 2048];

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

export async function searchUsda(query: string): Promise<FoodResult[]> {
  const key = process.env.USDA_API_KEY || "DEMO_KEY";
  const url = new URL("https://api.nal.usda.gov/fdc/v1/foods/search");
  url.searchParams.set("api_key", key);
  url.searchParams.set("query", query);
  url.searchParams.set("pageSize", "20");
  url.searchParams.set("dataType", "Foundation,SR Legacy,Survey (FNDDS),Branded");

  const res = await fetch(url, { cache: "no-store" });
  if (res.status === 429) throw new Error("The food database is busy (too many searches this hour). Try again later.");
  if (!res.ok) throw new Error(`Food search failed (${res.status}).`);
  const data = (await res.json()) as { foods?: RawFood[] };

  const results: FoodResult[] = [];
  for (const f of data.foods ?? []) {
    const list = f.foodNutrients ?? [];
    const calories = nutrient(list, ENERGY, ...ENERGY_ATWATER);
    if (calories === undefined) continue;
    const isBranded = f.dataType === "Branded";
    results.push({
      fdcId: f.fdcId,
      name: isBranded ? titleCase(f.description) : f.description,
      brand: isBranded ? (f.brandName || f.brandOwner || null) : null,
      per100: {
        calories,
        protein: nutrient(list, PROTEIN) ?? 0,
        carbs: nutrient(list, CARBS) ?? 0,
        fat: nutrient(list, FAT) ?? 0,
      },
      servingGrams:
        f.servingSize && f.servingSizeUnit?.toLowerCase() === "g" ? Math.round(f.servingSize) : null,
    });
  }
  // Generic (non-branded) foods first: they are usually what people mean.
  return results.sort((a, b) => Number(a.brand !== null) - Number(b.brand !== null));
}

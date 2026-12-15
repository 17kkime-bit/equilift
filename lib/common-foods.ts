// Everyday foods that show up instantly while typing, without calling the USDA API.
// Values are per 100 g, rounded from USDA FoodData Central (SR Legacy / FNDDS) averages.
// Format: [name, calories, protein g, carbs g, fat g, servings, extra search words]

export type Serving = { label: string; grams: number };
export type CommonFood = {
  id: string;
  name: string;
  per100: { calories: number; protein: number; carbs: number; fat: number };
  servings: Serving[];
  keywords: string;
};

type Row = [string, number, number, number, number, [string, number][], string?];

const ROWS: Row[] = [
  // Protein
  ["Egg, whole, cooked", 143, 12.6, 0.7, 9.5, [["1 large egg", 50]], "eggs scrambled fried boiled"],
  ["Egg whites", 52, 10.9, 0.7, 0.2, [["1 large egg white", 33], ["1 cup", 243]], "eggs"],
  ["Chicken breast, cooked, skinless", 165, 31, 0, 3.6, [["3 oz", 85], ["1 breast", 172]], "grilled baked"],
  ["Chicken thigh, cooked, skinless", 209, 26, 0, 10.9, [["1 thigh", 52], ["3 oz", 85]]],
  ["Chicken breast, rotisserie", 144, 28, 0, 3.6, [["3 oz", 85], ["1 cup shredded", 140]]],
  ["Chicken wings, roasted", 254, 24, 0, 17, [["1 wing", 34], ["6 wings", 204]]],
  ["Chicken tenders, breaded", 289, 16, 17, 17, [["1 tender", 30], ["3 tenders", 90]], "strips nuggets"],
  ["Ground chicken, cooked", 189, 23.3, 0, 10.9, [["3 oz", 85]]],
  ["Ground beef, 85% lean, cooked", 250, 25.9, 0, 15.4, [["3 oz", 85], ["1 patty", 85]], "hamburger meat"],
  ["Ground beef, 93% lean, cooked", 182, 26, 0, 8.2, [["3 oz", 85], ["1 patty", 85]], "hamburger meat"],
  ["Ground turkey, cooked", 203, 27.4, 0, 10.4, [["3 oz", 85], ["1 patty", 85]]],
  ["Steak, sirloin, cooked", 207, 30.1, 0, 8.8, [["3 oz", 85], ["1 steak", 220]], "beef"],
  ["Beef jerky", 410, 33.2, 11, 25.6, [["1 oz", 28]], "meat snack"],
  ["Salmon, cooked", 206, 22.1, 0, 12.4, [["3 oz", 85], ["1 fillet", 178]], "fish"],
  ["Tuna, canned in water, drained", 116, 25.5, 0, 0.8, [["3 oz", 85], ["1 can", 142]], "fish"],
  ["Shrimp, cooked", 99, 24, 0.2, 0.3, [["3 oz", 85], ["1 large shrimp", 6]]],
  ["Tilapia, cooked", 128, 26.2, 0, 2.7, [["1 fillet", 87], ["3 oz", 85]], "fish"],
  ["Cod, cooked", 105, 22.8, 0, 0.9, [["1 fillet", 180], ["3 oz", 85]], "fish"],
  ["Pork chop, cooked", 231, 25.7, 0, 13.4, [["1 chop", 145], ["3 oz", 85]]],
  ["Bacon, cooked", 541, 37, 1.4, 42, [["1 slice", 8]]],
  ["Turkey breast, deli sliced", 104, 17, 4.2, 1.7, [["1 slice", 28], ["2 oz", 56]], "lunch meat"],
  ["Tofu, firm", 144, 17.3, 2.8, 8.7, [["1/2 cup", 126], ["3 oz", 85]]],
  ["Yogurt, Greek, plain, nonfat", 59, 10.2, 3.6, 0.4, [["1 container", 170], ["1 cup", 245]]],
  ["Yogurt, Greek, plain, 2%", 73, 9.9, 3.9, 1.9, [["1 container", 170], ["1 cup", 245]]],
  ["Yogurt, Greek, vanilla, nonfat", 80, 8, 10.7, 0, [["1 container", 150]]],
  ["Yogurt, Greek, fruit, nonfat", 86, 7.3, 13.3, 0.2, [["1 container", 150]], "strawberry blueberry"],
  ["Yogurt, Greek, plain, whole milk", 97, 9, 4, 5, [["1 container", 170], ["1 cup", 245]]],
  ["Yogurt, Icelandic (skyr), plain", 63, 11, 4, 0.2, [["1 container", 150]], "siggis"],
  ["Yogurt, regular, plain, low-fat", 63, 5.3, 7, 1.6, [["1 container", 170], ["1 cup", 245]]],
  ["Yogurt, regular, vanilla, low-fat", 85, 4.9, 13.8, 1.2, [["1 container", 170]]],
  ["Cottage cheese, 2%", 84, 11, 4.3, 2.3, [["1/2 cup", 113], ["1 cup", 226]]],
  ["Cottage cheese, 4% (full fat)", 98, 11.1, 3.4, 4.3, [["1/2 cup", 113], ["1 cup", 226]]],
  ["Whey protein powder", 400, 80, 10, 5, [["1 scoop", 30]], "protein shake supplement"],
  ["Protein shake, ready to drink", 49, 9.2, 1.5, 0.9, [["1 bottle (11 oz)", 325]], "premier"],
  ["Protein bar", 333, 33, 37, 12, [["1 bar", 60]]],
  ["Powdered peanut butter", 417, 50, 33, 12.5, [["2 tbsp", 12]], "pb2 pb"],

  // Dairy and alternatives
  ["Milk, whole", 61, 3.2, 4.8, 3.3, [["1 cup", 244]]],
  ["Milk, 2%", 50, 3.3, 4.8, 2, [["1 cup", 244]]],
  ["Milk, skim", 34, 3.4, 5, 0.1, [["1 cup", 245]], "nonfat"],
  ["Milk, ultra-filtered, 2%", 50, 5.4, 2.5, 1.9, [["1 cup", 240]], "fairlife protein"],
  ["Chocolate milk, low-fat", 62, 3.2, 10.4, 1, [["1 cup", 250]]],
  ["Oat milk", 50, 1.3, 6.7, 2.1, [["1 cup", 240]], "oatly"],
  ["Almond milk, unsweetened", 15, 0.6, 0.6, 1.1, [["1 cup", 240]]],
  ["Cheddar cheese", 403, 24.9, 1.3, 33.1, [["1 slice", 28], ["1 oz", 28], ["1/4 cup shredded", 28]]],
  ["Mozzarella cheese, part skim", 254, 24.3, 2.8, 15.9, [["1 oz", 28], ["1 string cheese", 28]], "string"],
  ["Butter", 717, 0.9, 0.1, 81.1, [["1 tbsp", 14], ["1 tsp", 5]]],
  ["Ice cream, vanilla", 207, 3.5, 23.6, 11, [["1/2 cup", 66]]],

  // Grains and starches
  ["Rice, white, cooked", 130, 2.7, 28.2, 0.3, [["1 cup", 158], ["1/2 cup", 79]]],
  ["Rice, brown, cooked", 123, 2.7, 25.6, 1, [["1 cup", 195], ["1/2 cup", 98]]],
  ["Rice, jasmine, cooked", 129, 2.7, 28, 0.3, [["1 cup", 158], ["1/2 cup", 79]]],
  ["Rice, basmati, cooked", 121, 3.5, 25.2, 0.4, [["1 cup", 163], ["1/2 cup", 82]]],
  ["Rice, fried", 168, 4.3, 26, 5, [["1 cup", 198]]],
  ["Cream of rice, dry", 370, 6, 82, 0.5, [["1/4 cup", 45]], "cereal"],
  ["Pasta, cooked", 158, 5.8, 30.9, 0.9, [["1 cup", 140]], "spaghetti noodles"],
  ["Pasta, whole wheat, cooked", 149, 6, 31.2, 1.7, [["1 cup", 140]], "spaghetti noodles"],
  ["Oats, dry (rolled)", 379, 13.2, 67.7, 6.5, [["1/2 cup", 40], ["1 cup", 81]], "oatmeal"],
  ["Oatmeal, cooked with water", 71, 2.5, 12, 1.5, [["1 cup", 234]], "oats"],
  ["Bread, white", 266, 7.6, 50.6, 3.3, [["1 slice", 27]], "toast"],
  ["Bread, whole wheat", 252, 12.4, 42.7, 3.5, [["1 slice", 32]], "toast"],
  ["Bread, sourdough", 274, 10.8, 51.5, 2.4, [["1 slice", 50]], "toast"],
  ["Bread, multigrain", 265, 13.4, 43.3, 4.2, [["1 slice", 26]], "toast"],
  ["Bread, rye", 259, 8.5, 48.3, 3.3, [["1 slice", 32]], "toast"],
  ["Bread, sprouted grain (Ezekiel)", 235, 11.8, 44, 1.5, [["1 slice", 34]], "toast"],
  ["Bread, pita, white", 275, 9.1, 55.7, 1.2, [["1 pita (6.5\")", 60]]],
  ["Bread, pita, whole wheat", 266, 9.8, 55, 2.6, [["1 pita (6.5\")", 64]]],
  ["Bread, naan", 291, 9.6, 50.4, 5.7, [["1 naan", 90]]],
  ["Bread, hamburger bun", 279, 9.5, 49.4, 4.3, [["1 bun", 51]], "roll"],
  ["Croissant", 406, 8.2, 45.8, 21, [["1 medium", 57]]],
  ["Bagel, plain", 257, 10, 50.5, 1.6, [["1 bagel", 105]]],
  ["Bagel, whole wheat", 250, 10, 48, 1.6, [["1 bagel", 98]]],
  ["Bagel, cinnamon raisin", 274, 9.8, 55.2, 1.7, [["1 bagel", 99]]],
  ["English muffin", 227, 8.9, 44.2, 1.7, [["1 muffin", 57]]],
  ["Tortilla, flour", 306, 8.2, 50.4, 8, [["1 tortilla (8\")", 49]], "wrap"],
  ["Tortilla, whole wheat", 296, 9, 46, 8, [["1 tortilla (8\")", 45]], "wrap"],
  ["Tortilla, corn", 218, 5.7, 44.6, 2.9, [["1 tortilla", 26]], "taco"],
  ["Quinoa, cooked", 120, 4.4, 21.3, 1.9, [["1 cup", 185]]],
  ["Granola", 471, 10, 64, 20, [["1/2 cup", 60]], "cereal"],
  ["Corn flakes", 357, 7.5, 84, 0.4, [["1 cup", 28]], "cereal"],
  ["Toasted oat cereal", 376, 12.1, 73.2, 6.7, [["1 cup", 28]], "cereal cheerios"],
  ["Pancake", 227, 6.4, 28.3, 9.7, [["1 pancake (4\")", 38], ["1 pancake (6\")", 77]]],
  ["Potato, baked, with skin", 93, 2.5, 21.2, 0.1, [["1 medium", 173]]],
  ["Potato, boiled", 87, 1.9, 20.1, 0.1, [["1 medium", 136], ["1 cup diced", 156]]],
  ["Potato, mashed", 113, 1.9, 16.8, 4.2, [["1 cup", 210], ["1/2 cup", 105]], "mashed potatoes"],
  ["Potato, roasted", 150, 2.6, 22, 5.5, [["1 cup", 125]], "potatoes"],
  ["Hash browns", 265, 2.5, 35, 12.5, [["1/2 cup", 78], ["1 patty", 59]], "potato"],
  ["Tater tots", 191, 2.6, 26.8, 8.8, [["10 tots", 86]], "potato"],
  ["Sweet potato, baked", 90, 2, 20.7, 0.2, [["1 medium", 114]]],
  ["Sweet potato, mashed", 101, 1.8, 23.3, 0.2, [["1 cup", 255]]],
  ["Sweet potato fries", 229, 2.5, 29, 11.5, [["1 serving", 85]], "fries"],
  ["French fries", 312, 3.4, 41.4, 14.7, [["1 medium order", 117], ["1 small order", 71]], "fries potato"],

  // Fruit
  ["Banana", 89, 1.1, 22.8, 0.3, [["1 medium", 118], ["1 large", 136]]],
  ["Apple", 52, 0.3, 13.8, 0.2, [["1 medium", 182]]],
  ["Orange", 47, 0.9, 11.8, 0.1, [["1 medium", 131]]],
  ["Strawberries", 32, 0.7, 7.7, 0.3, [["1 cup", 152], ["1 berry", 12]]],
  ["Blueberries", 57, 0.7, 14.5, 0.3, [["1 cup", 148]]],
  ["Grapes", 69, 0.7, 18.1, 0.2, [["1 cup", 151]]],
  ["Avocado", 160, 2, 8.5, 14.7, [["1/2 avocado", 100], ["1 avocado", 201]], "guacamole"],
  ["Pineapple", 50, 0.5, 13.1, 0.1, [["1 cup chunks", 165]]],
  ["Mango", 60, 0.8, 15, 0.4, [["1 cup", 165]]],
  ["Dates, Medjool", 277, 1.8, 75, 0.2, [["1 date", 24]]],
  ["Watermelon", 30, 0.6, 7.6, 0.2, [["1 cup diced", 152]]],
  ["Raisins", 299, 3.1, 79.2, 0.5, [["1/4 cup", 40]]],

  // Vegetables
  ["Broccoli, cooked", 35, 2.4, 7.2, 0.4, [["1 cup", 156]]],
  ["Broccoli, raw", 34, 2.8, 6.6, 0.4, [["1 cup chopped", 91]]],
  ["Spinach, raw", 23, 2.9, 3.6, 0.4, [["1 cup", 30]]],
  ["Carrots, raw", 41, 0.9, 9.6, 0.2, [["1 medium", 61], ["1 baby carrot", 10]]],
  ["Romaine lettuce", 17, 1.2, 3.3, 0.3, [["1 cup shredded", 47]], "salad"],
  ["Tomato", 18, 0.9, 3.9, 0.2, [["1 medium", 123], ["1 slice", 20]]],
  ["Green beans, cooked", 35, 1.9, 7.9, 0.3, [["1 cup", 125]]],
  ["Asparagus, cooked", 22, 2.4, 4.1, 0.2, [["1 cup", 180], ["5 spears", 75]]],
  ["Brussels sprouts, cooked", 36, 2.6, 7.1, 0.5, [["1 cup", 156]]],
  ["Corn, cooked", 96, 3.4, 21, 1.5, [["1 cup", 154], ["1 ear", 103]]],
  ["Bell pepper", 31, 1, 6, 0.3, [["1 medium", 119]]],
  ["Cucumber", 15, 0.7, 3.6, 0.1, [["1 cup sliced", 104]]],
  ["Onion", 40, 1.1, 9.3, 0.1, [["1 medium", 110]]],
  ["Mushrooms", 22, 3.1, 3.3, 0.3, [["1 cup sliced", 70]]],
  ["Peas, cooked", 78, 5.2, 14.3, 0.3, [["1 cup", 160]]],

  // Beans, nuts, and seeds
  ["Black beans, cooked", 132, 8.9, 23.7, 0.5, [["1 cup", 172], ["1/2 cup", 86]]],
  ["Chickpeas, cooked", 164, 8.9, 27.4, 2.6, [["1 cup", 164]], "garbanzo"],
  ["Lentils, cooked", 116, 9, 20.1, 0.4, [["1 cup", 198]]],
  ["Edamame", 121, 11.9, 8.9, 5.2, [["1 cup shelled", 155]]],
  ["Hummus", 166, 7.9, 14.3, 9.6, [["2 tbsp", 30]]],
  ["Peanut butter", 588, 25, 20, 50, [["1 tbsp", 16], ["2 tbsp", 32]], "pb"],
  ["Almond butter", 614, 21, 19, 56, [["1 tbsp", 16], ["2 tbsp", 32]]],
  ["Almonds", 579, 21.2, 21.6, 49.9, [["1 oz (23 almonds)", 28]], "nuts"],
  ["Peanuts", 587, 24.4, 21.3, 49.7, [["1 oz", 28]], "nuts"],
  ["Walnuts", 654, 15.2, 13.7, 65.2, [["1 oz", 28]], "nuts"],
  ["Trail mix", 462, 13.8, 44.9, 29.4, [["1/4 cup", 37]]],

  // Fats, sauces, and sweeteners
  ["Olive oil", 884, 0, 0, 100, [["1 tbsp", 14], ["1 tsp", 5]], "cooking oil"],
  ["Mayonnaise", 680, 1, 0.6, 75, [["1 tbsp", 14]], "mayo"],
  ["Ranch dressing", 430, 1.3, 5.9, 44.5, [["2 tbsp", 30]], "salad dressing"],
  ["Ketchup", 101, 1, 27.4, 0.1, [["1 tbsp", 17]]],
  ["Salsa", 36, 1.5, 6.7, 0.2, [["2 tbsp", 32]]],
  ["BBQ sauce", 172, 0.8, 40.8, 0.6, [["2 tbsp", 34]], "barbecue"],
  ["Soy sauce", 53, 8.1, 4.9, 0.6, [["1 tbsp", 16]]],
  ["Honey", 304, 0.3, 82.4, 0, [["1 tbsp", 21]]],
  ["Jam or jelly", 278, 0.4, 68.9, 0.1, [["1 tbsp", 20]]],
  ["Maple syrup", 260, 0, 67, 0.1, [["1 tbsp", 20], ["1/4 cup", 80]], "pancake syrup"],
  ["Sugar", 387, 0, 100, 0, [["1 tsp", 4], ["1 tbsp", 13]]],

  // Snacks and meals
  ["Pizza, cheese", 266, 11.4, 33.3, 9.7, [["1 slice (14\")", 107]]],
  ["Cheeseburger, fast food", 252, 13, 27, 10.5, [["1 burger", 119]], "hamburger"],
  ["Potato chips", 536, 7, 53, 34.6, [["1 oz", 28]], "crisps"],
  ["Popcorn, air-popped", 387, 12.9, 77.8, 4.5, [["1 cup", 8], ["3 cups", 24]]],
  ["Rice cake", 387, 8.2, 81.5, 2.8, [["1 cake", 9]]],
  ["Dark chocolate (70–85%)", 598, 7.8, 45.9, 42.6, [["1 oz", 28]]],
  ["Chocolate chip cookie", 488, 5.4, 64, 24, [["1 medium cookie", 16]]],

  // Drinks
  ["Orange juice", 45, 0.7, 10.4, 0.2, [["1 cup", 248]], "oj"],
  ["Coffee, black", 1, 0.1, 0, 0, [["1 cup", 237]]],
  ["Soda (cola)", 42, 0, 10.6, 0, [["1 can (12 oz)", 368]], "coke pop"],
  ["Sports drink", 24, 0, 6, 0, [["1 bottle (20 oz)", 591]], "gatorade powerade"],
  ["Beer, regular", 43, 0.5, 3.6, 0, [["1 can (12 oz)", 356]]],
];

export const COMMON_FOODS: CommonFood[] = ROWS.map(([name, calories, protein, carbs, fat, servings, keywords], i) => ({
  id: `common-${i}`,
  name,
  per100: { calories, protein, carbs, fat },
  servings: servings.map(([label, grams]) => ({ label, grams })),
  keywords: `${name} ${keywords ?? ""}`.toLowerCase(),
}));

/** Instant local search: every word typed must start a word in the food's name or keywords. */
export function searchCommonFoods(query: string, limit = 12): CommonFood[] {
  const words = query.toLowerCase().split(/[^a-z0-9%]+/).filter(Boolean);
  if (words.length === 0) return [];
  const scored: { food: CommonFood; score: number }[] = [];
  for (const food of COMMON_FOODS) {
    const tokens = food.keywords.split(/[^a-z0-9%]+/);
    // Allow simple plurals: "eggs" matches "egg" (but "fries" doesn't turn into "frie" and match "fried").
    const singular = (w: string) => {
      if (w.length <= 3) return w;
      if (w.endsWith("oes")) return w.slice(0, -2); // potatoes → potato
      if (w.endsWith("ies") && w !== "fries") return `${w.slice(0, -3)}y`; // berries → berry
      if (w.endsWith("s") && !w.endsWith("es")) return w.slice(0, -1); // eggs → egg
      return w;
    };
    const matches = words.every((w) => tokens.some((t) => t.startsWith(w) || t.startsWith(singular(w))));
    if (!matches) continue;
    const name = food.name.toLowerCase();
    // Names that start with the search come first; ties keep list order (most common foods first).
    const score = (name.startsWith(words[0]) ? 0 : 1) + COMMON_FOODS.indexOf(food) / 1000;
    scored.push({ food, score });
  }
  return scored.sort((a, b) => a.score - b.score).slice(0, limit).map((s) => s.food);
}

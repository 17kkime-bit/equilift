"use client";

import { useRef, useState, useTransition } from "react";
import { searchCommonFoods, type Serving } from "@/lib/common-foods";
import type { FoodResult } from "@/lib/usda";
import type { GapResult } from "@/lib/suggestions";
import { addFood, searchFoods } from "./actions";

export type RecentFood = { fdcId: number | null; name: string; grams: number; per100: FoodResult["per100"] };
type Selected = {
  fdcId: number | null;
  name: string;
  brand: string | null;
  per100: FoodResult["per100"];
  servings: Serving[];
};

function defaultMeal() {
  const h = new Date().getHours();
  if (h < 10) return "breakfast";
  if (h < 15) return "lunch";
  if (h < 21) return "dinner";
  return "snack";
}

const fmt = (n: number) => Math.round(n);
const GRAMS = "grams";

const MACRO_LABEL = { protein: "Protein", carbs: "Carbs", fat: "Fat" } as const;

export function FoodLogger({ recent, gap }: { recent: RecentFood[]; gap: GapResult | null }) {
  const [query, setQuery] = useState("");
  const [usda, setUsda] = useState<{ query: string; brands: boolean; results: FoodResult[] } | null>(null);
  const [selected, setSelected] = useState<Selected | null>(null);
  const [servingKey, setServingKey] = useState("0");
  const [amount, setAmount] = useState("1");
  const [meal, setMeal] = useState(defaultMeal);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [searching, startSearch] = useTransition();
  const [saving, startSave] = useTransition();
  // Results already fetched this visit, so going back and forth never re-calls USDA.
  const cache = useRef(new Map<string, FoodResult[]>());

  const trimmed = query.trim();
  const common = searchCommonFoods(trimmed);

  function runUsdaSearch(brands: boolean) {
    const q = trimmed.toLowerCase();
    if (q.length < 2) return;
    setError("");
    setMessage("");
    const key = `${q}|${brands}`;
    const cached = cache.current.get(key);
    if (cached) {
      setUsda({ query: q, brands, results: cached });
      return;
    }
    startSearch(async () => {
      const r = await searchFoods(q, brands);
      if (r.error) {
        setError(r.error);
        return;
      }
      cache.current.set(key, r.results ?? []);
      setUsda({ query: q, brands, results: r.results ?? [] });
    });
  }

  function choose(food: Selected, preset?: { servingIndex: number; qty: number }) {
    setSelected(food);
    setServingKey(preset ? String(preset.servingIndex) : food.servings.length ? "0" : GRAMS);
    setAmount(preset ? String(preset.qty) : food.servings.length ? "1" : "100");
    setError("");
    setMessage("");
  }

  function save(food: Selected, grams: number) {
    startSave(async () => {
      const r = await addFood({ fdcId: food.fdcId, name: food.name, grams, meal, per100: food.per100 });
      if (r.error) {
        setError(r.error);
        return;
      }
      setMessage(`Added ${food.name} to ${meal}.`);
      setSelected(null);
      setUsda(null);
      setQuery("");
    });
  }

  // Serving choices: the food's own servings, then ounces and grams for anything else.
  const options: { key: string; label: string; grams: number }[] = selected
    ? [
        ...selected.servings.map((s, i) => ({ key: String(i), label: `${s.label} (${fmt(s.grams)} g)`, grams: s.grams })),
        { key: "oz", label: "ounces (28 g each)", grams: 28.35 },
        { key: GRAMS, label: "grams", grams: 1 },
      ]
    : [];
  const option = options.find((o) => o.key === servingKey) ?? options[0];
  const grams = option ? Math.round(Number(amount || 0) * option.grams * 10) / 10 : 0;
  const scaled = selected
    ? {
        calories: (selected.per100.calories * grams) / 100,
        protein: (selected.per100.protein * grams) / 100,
        carbs: (selected.per100.carbs * grams) / 100,
        fat: (selected.per100.fat * grams) / 100,
      }
    : null;
  const showingUsda = usda && usda.query === trimmed.toLowerCase();

  return (
    <section className="card">
      <h2>Add food</h2>
      <div className="field">
        <label htmlFor="meal">Meal</label>
        <select id="meal" value={meal} onChange={(e) => setMeal(e.target.value)}>
          <option value="breakfast">Breakfast</option>
          <option value="lunch">Lunch</option>
          <option value="dinner">Dinner</option>
          <option value="snack">Snack</option>
        </select>
      </div>

      {!selected && (
        <>
          <form
            className="row"
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              // Enter picks the top common food if there is one; otherwise searches USDA.
              if (common.length && !showingUsda) choose({ ...common[0], fdcId: null, brand: null });
              else runUsdaSearch(false);
            }}
          >
            <input
              aria-label="Search foods"
              placeholder="Start typing, e.g. eggs or rice"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setError("");
              }}
              autoComplete="off"
              style={{ flex: 3 }}
            />
          </form>

          {trimmed.length > 0 && (
            <div className="results">
              {common.length > 0 && <h3 className="results-label">Common foods</h3>}
              {common.map((f) => (
                <button key={f.id} type="button" onClick={() => choose({ ...f, fdcId: null, brand: null })}>
                  {f.name}
                  <span className="meta">
                    {f.servings[0].label}: {fmt((f.per100.calories * f.servings[0].grams) / 100)} cal · P{" "}
                    {fmt((f.per100.protein * f.servings[0].grams) / 100)} g
                  </span>
                </button>
              ))}

              {showingUsda && (
                <>
                  <h3 className="results-label">
                    {usda.brands ? "Brand-name foods" : "More foods"} from USDA
                  </h3>
                  {usda.results.length === 0 && <p className="muted">No matches. Try a simpler word.</p>}
                  {usda.results.map((f) => (
                    <button key={f.fdcId} type="button" onClick={() => choose(f)}>
                      {f.name}
                      <span className="meta">
                        {f.brand ? `${f.brand} · ` : ""}
                        {f.servings[0]
                          ? `${f.servings[0].label}: ${fmt((f.per100.calories * f.servings[0].grams) / 100)} cal`
                          : `100 g: ${fmt(f.per100.calories)} cal`}
                        {" · "}P {fmt(((f.servings[0]?.grams ?? 100) * f.per100.protein) / 100)} g
                      </span>
                    </button>
                  ))}
                </>
              )}

              <div className="chips" style={{ marginTop: 6 }}>
                {(!showingUsda || usda.brands) && (
                  <button type="button" className="small" disabled={searching || trimmed.length < 2} onClick={() => runUsdaSearch(false)}>
                    {searching ? "Searching…" : `Search more foods for “${trimmed}”`}
                  </button>
                )}
                {showingUsda && !usda.brands && (
                  <button type="button" className="small" disabled={searching} onClick={() => runUsdaSearch(true)}>
                    {searching ? "Searching…" : "Show brand-name foods"}
                  </button>
                )}
              </div>
            </div>
          )}

          {trimmed.length === 0 && gap && (gap.message || gap.gaps.length > 0) && (
            <div className="gap-box">
              <h3 style={{ marginTop: 0 }}>Fill the gap</h3>
              {gap.message && <p className="muted" style={{ margin: 0 }}>{gap.message}</p>}
              {gap.gaps.map((g) => (
                <div key={g.macro} className={`gap-group gap-${g.macro}`}>
                  <div className="gap-head">
                    <span className="gap-dot" aria-hidden="true" />
                    <strong>{MACRO_LABEL[g.macro]}</strong>
                    <span className="muted"> · {g.remaining} g to go</span>
                  </div>
                  <div className="gap-options">
                    {g.foods.map((sug) => {
                      const serving = sug.food.servings[sug.servingIndex];
                      return (
                        <button
                          key={sug.food.id}
                          type="button"
                          className="gap-option"
                          onClick={() =>
                            choose({ ...sug.food, fdcId: null, brand: null }, { servingIndex: sug.servingIndex, qty: sug.qty })
                          }
                        >
                          <span className="gap-name">{sug.food.name}</span>
                          <span className="meta">
                            {sug.qty === 1 ? "" : `${sug.qty} × `}
                            {serving.label} · +{fmt(sug.adds[g.macro])} g {g.macro} · {fmt(sug.adds.calories)} cal
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
              {gap.gaps.length > 0 && <p className="hint" style={{ marginBottom: 0 }}>Tap one to adjust the amount, then add it.</p>}
            </div>
          )}

          {trimmed.length === 0 && recent.length > 0 && (
            <div style={{ marginTop: 14 }}>
              <h3>Recent foods · tap to log again</h3>
              <div className="chips">
                {recent.map((r) => (
                  <button
                    key={`${r.fdcId}-${r.name}`}
                    type="button"
                    className="small"
                    disabled={saving}
                    onClick={() => save({ ...r, brand: null, servings: [] }, r.grams)}
                  >
                    {r.name.length > 28 ? `${r.name.slice(0, 27)}…` : r.name} · {r.grams} g
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {selected && scaled && (
        <div>
          <p style={{ margin: "0 0 10px" }}>
            <strong>{selected.name}</strong>
            {selected.brand && <span className="muted"> · {selected.brand}</span>}
          </p>
          <div className="row field">
            <div style={{ flex: 1 }}>
              <label htmlFor="amount">Amount</label>
              <input
                id="amount"
                type="number"
                inputMode="decimal"
                min={0}
                step={servingKey === GRAMS ? 1 : 0.25}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>
            <div style={{ flex: 2.5 }}>
              <label htmlFor="serving">Serving</label>
              <select
                id="serving"
                value={servingKey}
                onChange={(e) => {
                  const next = e.target.value;
                  // Switching to grams? Start from the current total so the numbers carry over.
                  if (next === GRAMS && servingKey !== GRAMS) setAmount(String(fmt(grams) || 100));
                  else if (servingKey === GRAMS && next !== GRAMS) setAmount("1");
                  setServingKey(next);
                }}
              >
                {options.map((o) => (
                  <option key={o.key} value={o.key}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="stats" style={{ gridTemplateColumns: "repeat(4, 1fr)", marginBottom: 6 }}>
            <div className="stat"><strong>{fmt(scaled.calories)}</strong><span>cal</span></div>
            <div className="stat"><strong>{fmt(scaled.protein)}g</strong><span>protein</span></div>
            <div className="stat"><strong>{fmt(scaled.carbs)}g</strong><span>carbs</span></div>
            <div className="stat"><strong>{fmt(scaled.fat)}g</strong><span>fat</span></div>
          </div>
          <p className="hint" style={{ marginTop: 0, marginBottom: 12 }}>Total: {grams} g</p>
          <div className="chips">
            <button type="button" className="primary" disabled={saving || !(grams > 0)} onClick={() => save(selected, grams)}>
              {saving ? "Adding…" : `Add to ${meal}`}
            </button>
            <button type="button" onClick={() => setSelected(null)}>Back</button>
          </div>
        </div>
      )}

      {error && <p className="error" role="alert">{error}</p>}
      {message && <p className="hint" role="status">✓ {message}</p>}
      <p className="hint">Common foods use USDA average values. More foods come from USDA FoodData Central.</p>
    </section>
  );
}

"use client";

import { useState, useTransition } from "react";
import type { FoodResult } from "@/lib/usda";
import { addFood, searchFoods } from "./actions";

export type RecentFood = { fdcId: number | null; name: string; grams: number; per100: FoodResult["per100"] };
type Selected = { fdcId: number | null; name: string; brand: string | null; per100: FoodResult["per100"] };

function defaultMeal() {
  const h = new Date().getHours();
  if (h < 10) return "breakfast";
  if (h < 15) return "lunch";
  if (h < 21) return "dinner";
  return "snack";
}

const fmt = (n: number) => Math.round(n);

export function FoodLogger({ recent }: { recent: RecentFood[] }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<FoodResult[] | null>(null);
  const [selected, setSelected] = useState<Selected | null>(null);
  const [grams, setGrams] = useState("100");
  const [meal, setMeal] = useState(defaultMeal);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [searching, startSearch] = useTransition();
  const [saving, startSave] = useTransition();

  function search(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");
    startSearch(async () => {
      const r = await searchFoods(query);
      if (r.error) setError(r.error);
      setResults(r.results ?? null);
    });
  }

  function choose(food: Selected, startGrams: number | null) {
    setSelected(food);
    setGrams(String(startGrams ?? 100));
    setError("");
    setMessage("");
  }

  function save(food: Selected, g: number) {
    startSave(async () => {
      const r = await addFood({ fdcId: food.fdcId, name: food.name, grams: g, meal, per100: food.per100 });
      if (r.error) {
        setError(r.error);
        return;
      }
      setMessage(`Added ${food.name} to ${meal}.`);
      setSelected(null);
      setResults(null);
      setQuery("");
    });
  }

  const g = Number(grams) || 0;
  const scaled = selected
    ? {
        calories: (selected.per100.calories * g) / 100,
        protein: (selected.per100.protein * g) / 100,
        carbs: (selected.per100.carbs * g) / 100,
        fat: (selected.per100.fat * g) / 100,
      }
    : null;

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
          <form onSubmit={search} className="row" role="search">
            <input
              aria-label="Search foods"
              placeholder="Search foods, e.g. chicken breast"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              style={{ flex: 3 }}
            />
            <button type="submit" className="primary" disabled={searching || query.trim().length < 2}>
              {searching ? "…" : "Search"}
            </button>
          </form>

          {results && (
            <div className="results">
              {results.length === 0 && <p className="muted">No foods found. Try a simpler name.</p>}
              {results.map((f) => (
                <button key={f.fdcId} type="button" onClick={() => choose(f, f.servingGrams)}>
                  {f.name}
                  <span className="meta">
                    {f.brand ? `${f.brand} · ` : ""}per 100 g: {fmt(f.per100.calories)} cal · P {fmt(f.per100.protein)} · C{" "}
                    {fmt(f.per100.carbs)} · F {fmt(f.per100.fat)}
                  </span>
                </button>
              ))}
            </div>
          )}

          {!results && recent.length > 0 && (
            <div style={{ marginTop: 14 }}>
              <h3>Recent foods · tap to log again</h3>
              <div className="chips">
                {recent.map((r) => (
                  <button
                    key={`${r.fdcId}-${r.name}`}
                    type="button"
                    className="small"
                    disabled={saving}
                    onClick={() => save({ ...r, brand: null }, r.grams)}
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
          <div className="field">
            <label htmlFor="grams">Serving (grams)</label>
            <input id="grams" type="number" inputMode="decimal" min={1} max={5000} value={grams} onChange={(e) => setGrams(e.target.value)} />
          </div>
          <div className="stats" style={{ gridTemplateColumns: "repeat(4, 1fr)", marginBottom: 12 }}>
            <div className="stat"><strong>{fmt(scaled.calories)}</strong><span>cal</span></div>
            <div className="stat"><strong>{fmt(scaled.protein)}g</strong><span>protein</span></div>
            <div className="stat"><strong>{fmt(scaled.carbs)}g</strong><span>carbs</span></div>
            <div className="stat"><strong>{fmt(scaled.fat)}g</strong><span>fat</span></div>
          </div>
          <div className="chips">
            <button type="button" className="primary" disabled={saving || !(g > 0)} onClick={() => save(selected, g)}>
              {saving ? "Adding…" : `Add to ${meal}`}
            </button>
            <button type="button" onClick={() => setSelected(null)}>Back</button>
          </div>
        </div>
      )}

      {error && <p className="error" role="alert">{error}</p>}
      {message && <p className="hint" role="status">✓ {message}</p>}
      <p className="hint">Food data from USDA FoodData Central.</p>
    </section>
  );
}

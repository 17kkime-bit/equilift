import Link from "next/link";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { addDays, formatDay, todayISO } from "@/lib/dates";
import { streakDays } from "@/lib/fitness";
import { buildInsights, type DayFood } from "@/lib/insights";
import { getProfile, profileTargets } from "@/lib/profile";
import { cardioMinutes, exerciseOrder, loadHistory, volume } from "@/lib/workouts";
import { formatCardio } from "@/lib/cardio";
import { MacroRings, sumTotals } from "./components/macro-rings";

export default function TodayPage({ searchParams }: PageProps<"/">) {
  return (
    <main>
      <Suspense fallback={<p className="hint">Loading your day…</p>}>
        <Dashboard searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

type Food = { eaten_on: string; calories: number; protein_g: number; carbs_g: number; fat_g: number };
type Med = { done_on: string; minutes: number; stress_before: number; stress_after: number };

async function Dashboard({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  const params = await searchParams;
  const supabase = await createClient();
  const today = todayISO();
  const weekStart = addDays(today, -6);
  const lastWeekStart = addDays(today, -13);

  const [profile, history, foodRes, medRes] = await Promise.all([
    getProfile(supabase),
    loadHistory(supabase),
    supabase.from("food_logs").select("eaten_on, calories, protein_g, carbs_g, fat_g").gte("eaten_on", weekStart),
    supabase.from("meditation_sessions").select("done_on, minutes, stress_before, stress_after").order("done_on", { ascending: false }).limit(500),
  ]);

  const food = (foodRes.data ?? []) as Food[];
  const meds = ((medRes.data ?? []) as Med[]).map((m) => ({ ...m, minutes: Number(m.minutes) }));
  const targets = profile ? profileTargets(profile) : null;

  // Today
  const todayFood = sumTotals(food.filter((f) => f.eaten_on === today));
  const todayWorkouts = history.workouts.filter((w) => w.performed_on === today);
  const todayMed = meds.filter((m) => m.done_on === today);
  const streak = streakDays(new Set(meds.map((m) => m.done_on)), today, addDays);

  // This week vs last week
  const inRange = (d: string, from: string, to: string) => d >= from && d <= to;
  const thisWeek = history.workouts.filter((w) => inRange(w.performed_on, weekStart, today));
  const lastWeek = history.workouts.filter((w) => inRange(w.performed_on, lastWeekStart, addDays(weekStart, -1)));
  const foodByDay = new Map<string, DayFood>();
  for (const f of food) {
    const d = foodByDay.get(f.eaten_on) ?? { calories: 0, protein: 0 };
    d.calories += Number(f.calories);
    d.protein += Number(f.protein_g);
    foodByDay.set(f.eaten_on, d);
  }
  const weekMeds = meds.filter((m) => inRange(m.done_on, weekStart, today));
  const insights = buildInsights({
    targets,
    trainingDays: new Set(thisWeek.map((w) => w.performed_on)),
    foodByDay,
    meditation: weekMeds,
    workoutsThisWeek: thisWeek.length,
    workoutsLastWeek: lastWeek.length,
    volumeThisWeek: thisWeek.reduce((s, w) => s + volume(w.sets), 0),
    volumeLastWeek: lastWeek.reduce((s, w) => s + volume(w.sets), 0),
  });
  const avgCalories = foodByDay.size
    ? Math.round([...foodByDay.values()].reduce((s, d) => s + d.calories, 0) / foodByDay.size)
    : 0;
  const name = (id: string) => history.exercises.get(id)?.name ?? "Exercise";

  return (
    <>
      <h1>Today</h1>
      <p className="subtitle">{formatDay(today)}</p>

      {params.goals === "saved" && (
        <div className="success" role="status">✓ Goals saved. Your daily targets are updated.</div>
      )}
      {!profile && (
        <div className="success">
          <strong>Welcome to Equilift!</strong> <Link href="/goals">Set your goals</Link> to get personalized calorie and macro targets.
        </div>
      )}

      <section className="card">
        <div className="card-head">
          <h2>Nutrition</h2>
          <Link href="/food" className="button small">+ Log food</Link>
        </div>
        {targets ? (
          <MacroRings eaten={todayFood} targets={targets} />
        ) : (
          <p className="muted" style={{ margin: 0 }}>{Math.round(todayFood.calories)} calories logged today.</p>
        )}
      </section>

      <section className="card">
        <div className="card-head">
          <h2>Training</h2>
          <Link href="/workouts/new" className="button small">+ Log workout</Link>
        </div>
        {todayWorkouts.length === 0 ? (
          <p className="muted" style={{ margin: 0 }}>No workout logged today.</p>
        ) : (
          <ul className="list">
            {todayWorkouts.flatMap((w) =>
              exerciseOrder(w.sets).map((id) => {
                const sets = w.sets.filter((s) => s.exercise_id === id);
                return (
                  <li key={`${w.id}-${id}`}>
                    <div className="grow">
                      <div className="title">
                        {name(id)}
                        {history.prs.has(`${w.id}:${id}`) && <span className="badge">PR</span>}
                      </div>
                      <div className="meta">{sets.map((s) => `${s.reps}×${s.weight_lb}`).join(", ")}</div>
                    </div>
                  </li>
                );
              }),
            )}
            {todayWorkouts.flatMap((w) =>
              w.cardio.map((c) => (
                <li key={c.id}>
                  <div className="grow">
                    <div className="title">
                      {name(c.exercise_id)} <span className="badge cardio-badge">Cardio</span>
                    </div>
                    <div className="meta">{formatCardio(name(c.exercise_id), c)}</div>
                  </div>
                </li>
              )),
            )}
          </ul>
        )}
      </section>

      <section className="card">
        <div className="card-head">
          <h2>Mindfulness</h2>
          <Link href="/meditate" className="button small">Meditate</Link>
        </div>
        <p className="muted" style={{ margin: 0 }}>
          {todayMed.length
            ? `${Math.round(todayMed.reduce((s, m) => s + m.minutes, 0))} min meditated today`
            : todayWorkouts.length
              ? "You trained today. A 5-minute recovery session helps you cool down."
              : "No meditation yet today."}
          {" · "}🔥 {streak}-day streak
        </p>
      </section>

      <section className="card">
        <h2>This week</h2>
        <div className="stats" style={{ marginBottom: 12, gridTemplateColumns: "repeat(4, 1fr)" }}>
          <div className="stat"><strong>{thisWeek.length}</strong><span>workouts</span></div>
          <div className="stat"><strong>{Math.round(cardioMinutes(thisWeek))}</strong><span>cardio min</span></div>
          <div className="stat"><strong>{avgCalories || "–"}</strong><span>avg calories</span></div>
          <div className="stat"><strong>{Math.round(weekMeds.reduce((s, m) => s + m.minutes, 0))}</strong><span>meditation min</span></div>
        </div>
        <h3>Insights</h3>
        {insights.map((i, n) => (
          <div className="insight" key={n}>
            <span className="icon" aria-hidden="true">{i.icon}</span>
            <span>{i.text}</span>
          </div>
        ))}
        <p className="hint">Based on the last 7 days.</p>
      </section>
    </>
  );
}

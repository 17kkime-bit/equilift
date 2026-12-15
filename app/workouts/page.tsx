import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { formatDay } from "@/lib/dates";
import { bestPerExercise, exerciseOrder, loadHistory, volume } from "@/lib/workouts";
import { ProgressChart } from "../components/progress-chart";
import { deleteWorkout } from "./actions";

export const metadata: Metadata = { title: "Workouts · Equilift" };

export default function WorkoutsPage({ searchParams }: PageProps<"/workouts">) {
  return (
    <main>
      <div className="card-head">
        <div>
          <h1>Workouts</h1>
          <p className="subtitle" style={{ margin: 0 }}>Track every lift and watch your strength climb.</p>
        </div>
        <Link href="/workouts/new" className="button primary">+ Log workout</Link>
      </div>
      <div style={{ height: 16 }} />
      <Suspense fallback={<p className="hint">Loading your workouts…</p>}>
        <WorkoutsContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function WorkoutsContent({ searchParams }: { searchParams: PageProps<"/workouts">["searchParams"] }) {
  const params = await searchParams;
  const saved = typeof params.saved === "string" ? params.saved : undefined;
  const chosen = typeof params.exercise === "string" ? params.exercise : undefined;

  const supabase = await createClient();
  const { exercises, workouts, prs } = await loadHistory(supabase);
  const name = (id: string) => exercises.get(id)?.name ?? "Exercise";

  if (workouts.length === 0) {
    return (
      <section className="card">
        <p style={{ marginTop: 0 }}>No workouts yet. Log your first one to start tracking progress.</p>
        <Link href="/workouts/new" className="button primary">Log your first workout</Link>
      </section>
    );
  }

  const savedWorkout = saved ? workouts.find((w) => w.id === saved) : undefined;
  const savedPrs = savedWorkout ? exerciseOrder(savedWorkout.sets).filter((id) => prs.has(`${savedWorkout.id}:${id}`)) : [];

  // Exercises the user has logged, most-trained first, for the chart picker.
  const counts = new Map<string, number>();
  for (const w of workouts) for (const id of exerciseOrder(w.sets)) counts.set(id, (counts.get(id) ?? 0) + 1);
  const logged = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id);
  const chartExercise = chosen && counts.has(chosen) ? chosen : logged[0];
  const points = workouts
    .filter((w) => w.sets.some((s) => s.exercise_id === chartExercise))
    .map((w) => ({
      date: w.performed_on,
      value: bestPerExercise(w.sets).get(chartExercise)!,
      pr: prs.has(`${w.id}:${chartExercise}`),
    }));
  const allTime = Math.max(...points.map((p) => p.value));

  return (
    <>
      {savedWorkout && (
        <div className="success" role="status">
          <strong>Workout saved!</strong>
          {savedPrs.length > 0 && (
            <div>🏆 New PR{savedPrs.length > 1 ? "s" : ""}: {savedPrs.map(name).join(", ")}</div>
          )}
          <div style={{ marginTop: 6 }}>
            Cool down with a{" "}
            <Link href="/meditate?type=recovery&minutes=5">5-minute recovery meditation</Link>.
          </div>
        </div>
      )}

      <section className="card">
        <div className="card-head">
          <h2>Progress: {name(chartExercise)}</h2>
          <span className="muted" style={{ fontSize: "0.85rem" }}>Best est. 1RM {allTime} lb</span>
        </div>
        <ProgressChart points={points} />
        <div className="chips" style={{ marginTop: 10 }}>
          {logged.map((id) => (
            <Link key={id} href={`/workouts?exercise=${id}`} className={`button small${id === chartExercise ? " primary" : ""}`}>
              {name(id)}
            </Link>
          ))}
        </div>
        <p className="hint">Estimated 1RM uses the Epley formula: weight × (1 + reps ÷ 30). Filled dots are PRs.</p>
      </section>

      <section className="card">
        <h2>Recent workouts</h2>
        <ul className="list">
          {[...workouts].reverse().slice(0, 20).map((w) => (
            <li key={w.id}>
              <div className="grow">
                <div className="title">{formatDay(w.performed_on)}</div>
                {exerciseOrder(w.sets).map((id) => {
                  const sets = w.sets.filter((s) => s.exercise_id === id);
                  return (
                    <div className="meta" key={id}>
                      {name(id)}: {sets.map((s) => `${s.reps}×${s.weight_lb}`).join(", ")}
                      {prs.has(`${w.id}:${id}`) && <span className="badge">PR</span>}
                    </div>
                  );
                })}
                <div className="meta">Volume {Math.round(volume(w.sets)).toLocaleString()} lb{w.notes ? ` · ${w.notes}` : ""}</div>
              </div>
              <form action={deleteWorkout} className="inline">
                <input type="hidden" name="id" value={w.id} />
                <button type="submit" className="link small" aria-label={`Delete workout from ${formatDay(w.performed_on)}`}>
                  Delete
                </button>
              </form>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

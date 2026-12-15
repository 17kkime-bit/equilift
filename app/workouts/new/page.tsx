import type { Metadata } from "next";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { todayISO, formatDay } from "@/lib/dates";
import { loadHistory, loadTemplates, exerciseOrder } from "@/lib/workouts";
import { WorkoutBuilder, type LastSession } from "./workout-builder";

export const metadata: Metadata = { title: "Log workout · Equilift" };

export default function NewWorkoutPage({ searchParams }: PageProps<"/workouts/new">) {
  return (
    <main>
      <h1>Log a workout</h1>
      <p className="subtitle">Add exercises and sets. Numbers from your last session fill in for you.</p>
      <Suspense fallback={<p className="hint">Loading exercises…</p>}>
        <BuilderLoader searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function BuilderLoader({ searchParams }: { searchParams: PageProps<"/workouts/new">["searchParams"] }) {
  const params = await searchParams;
  const startWith = typeof params.template === "string" ? params.template : undefined;
  const supabase = await createClient();
  const [history, templates] = await Promise.all([loadHistory(supabase), loadTemplates(supabase)]);

  // The most recent sets for each exercise, used to pre-fill the form.
  const last: Record<string, LastSession> = {};
  for (const wk of history.workouts) {
    for (const exerciseId of exerciseOrder(wk.sets)) {
      last[exerciseId] = {
        date: formatDay(wk.performed_on),
        sets: wk.sets.filter((s) => s.exercise_id === exerciseId).map((s) => ({ reps: s.reps, weight: s.weight_lb })),
      };
    }
  }

  return (
    <WorkoutBuilder
      // Next.js keeps this form alive between visits; a new key gives a fresh form whenever
      // a different saved workout is chosen or a workout has been logged since.
      key={`${startWith ?? "new"}-${history.workouts.length}-${templates[0]?.updated_at ?? ""}`}
      exercises={[...history.exercises.values()]}
      last={last}
      today={todayISO()}
      templates={templates}
      startWith={startWith}
    />
  );
}

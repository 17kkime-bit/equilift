import type { Metadata } from "next";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { addDays, formatDay, todayISO } from "@/lib/dates";
import { MEDITATION_TYPES, streakDays, type MeditationType } from "@/lib/fitness";
import { MeditationSession } from "./session";

export const metadata: Metadata = { title: "Meditate · Equilift" };

type Row = { id: string; done_on: string; session_type: MeditationType; minutes: number; stress_before: number; stress_after: number };

export default function MeditatePage({ searchParams }: PageProps<"/meditate">) {
  return (
    <main>
      <h1>Meditate</h1>
      <p className="subtitle">A few calm minutes to lower stress and help you recover.</p>
      <Suspense fallback={<p className="hint">Loading…</p>}>
        <MeditateContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function MeditateContent({ searchParams }: { searchParams: PageProps<"/meditate">["searchParams"] }) {
  const params = await searchParams;
  const type = (typeof params.type === "string" && params.type in MEDITATION_TYPES ? params.type : "breathing") as MeditationType;
  const minutes = [3, 5, 10].includes(Number(params.minutes)) ? Number(params.minutes) : 5;

  const supabase = await createClient();
  const { data } = await supabase
    .from("meditation_sessions")
    .select("id, done_on, session_type, minutes, stress_before, stress_after")
    .order("created_at", { ascending: false })
    .limit(500);
  const rows = (data ?? []) as Row[];

  const streak = streakDays(new Set(rows.map((r) => r.done_on)), todayISO(), addDays);
  const totalMin = Math.round(rows.reduce((s, r) => s + Number(r.minutes), 0));
  const avgDrop = rows.length ? rows.reduce((s, r) => s + (r.stress_before - r.stress_after), 0) / rows.length : 0;

  return (
    <>
      <div className="stats" style={{ marginBottom: 14 }}>
        <div className="stat"><strong>🔥 {streak}</strong><span>day streak</span></div>
        <div className="stat"><strong>{totalMin}</strong><span>total minutes</span></div>
        <div className="stat"><strong>{rows.length ? (avgDrop >= 0 ? "−" : "+") + Math.abs(avgDrop).toFixed(1) : "–"}</strong><span>avg stress change</span></div>
      </div>

      <MeditationSession initialType={type} initialMinutes={minutes} />

      {rows.length > 0 && (
        <section className="card">
          <h2>Recent sessions</h2>
          <ul className="list">
            {rows.slice(0, 10).map((r) => (
              <li key={r.id}>
                <div className="grow">
                  <div className="title">{MEDITATION_TYPES[r.session_type]}</div>
                  <div className="meta">{formatDay(r.done_on)} · {Number(r.minutes)} min</div>
                </div>
                <span className="muted">Stress {r.stress_before} → {r.stress_after}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

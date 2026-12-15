"use client";

import { useActionState, useState } from "react";
import { ACTIVITY_LABELS, GOAL_LABELS, calculateTargets, type Activity, type Goal, type Sex } from "@/lib/fitness";
import type { Profile } from "@/lib/profile";
import { saveGoals } from "./actions";

export function GoalsForm({ profile }: { profile: Profile | null }) {
  const [state, formAction, pending] = useActionState(saveGoals, {});
  const startHeight = Number(profile?.height_in ?? 68);
  const [v, setV] = useState({
    age: String(profile?.age ?? ""),
    sex: (profile?.sex ?? "male") as Sex,
    feet: String(Math.floor(startHeight / 12)),
    inches: String(Math.round(startHeight % 12)),
    weight: String(profile?.weight_lb ?? ""),
    activity: (profile?.activity ?? "moderate") as Activity,
    goal: (profile?.goal ?? "maintain") as Goal,
  });
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setV({ ...v, [k]: e.target.value });

  const heightIn = Number(v.feet) * 12 + Number(v.inches || 0);
  const ready = Number(v.age) >= 13 && Number(v.weight) >= 70 && heightIn >= 48;
  const preview = ready
    ? calculateTargets({ age: Number(v.age), sex: v.sex, heightIn, weightLb: Number(v.weight), activity: v.activity, goal: v.goal })
    : null;

  return (
    <form action={formAction}>
      <section className="card">
        <h2>About you</h2>
        <div className="row field">
          <div>
            <label htmlFor="age">Age</label>
            <input id="age" name="age" type="number" inputMode="numeric" min={13} max={100} required value={v.age} onChange={set("age")} />
          </div>
          <div>
            <label htmlFor="sex">Sex</label>
            <select id="sex" name="sex" value={v.sex} onChange={set("sex")}>
              <option value="male">Male</option>
              <option value="female">Female</option>
            </select>
          </div>
        </div>
        <div className="row field">
          <div>
            <label htmlFor="feet">Height (ft)</label>
            <input id="feet" name="feet" type="number" inputMode="numeric" min={4} max={7} required value={v.feet} onChange={set("feet")} />
          </div>
          <div>
            <label htmlFor="inches">(in)</label>
            <input id="inches" name="inches" type="number" inputMode="numeric" min={0} max={11} value={v.inches} onChange={set("inches")} />
          </div>
          <div>
            <label htmlFor="weight">Weight (lb)</label>
            <input id="weight" name="weight" type="number" inputMode="decimal" step="0.1" min={70} max={600} required value={v.weight} onChange={set("weight")} />
          </div>
        </div>
        <div className="field">
          <label htmlFor="activity">Activity level</label>
          <select id="activity" name="activity" value={v.activity} onChange={set("activity")}>
            {Object.entries(ACTIVITY_LABELS).map(([k, label]) => (
              <option key={k} value={k}>{label}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="goal">Goal</label>
          <select id="goal" name="goal" value={v.goal} onChange={set("goal")}>
            {Object.entries(GOAL_LABELS).map(([k, label]) => (
              <option key={k} value={k}>{label}</option>
            ))}
          </select>
        </div>
      </section>

      <section className="card">
        <h2>Your daily targets</h2>
        {preview ? (
          <div className="stats" style={{ gridTemplateColumns: "repeat(4, 1fr)" }}>
            <div className="stat"><strong>{preview.calories}</strong><span>calories</span></div>
            <div className="stat"><strong>{preview.protein}g</strong><span>protein</span></div>
            <div className="stat"><strong>{preview.carbs}g</strong><span>carbs</span></div>
            <div className="stat"><strong>{preview.fat}g</strong><span>fat</span></div>
          </div>
        ) : (
          <p className="muted" style={{ margin: 0 }}>Fill in your age, height, and weight to see your targets.</p>
        )}
        <p className="hint">
          Calories use the Mifflin-St Jeor equation times your activity level, then −500 to lose fat or +300 to build muscle.
          Protein is 0.8 g per lb (1 g when losing fat), fat is 25% of calories, and carbs fill the rest.
        </p>
      </section>

      {state.error && <p className="error" role="alert">{state.error}</p>}
      <button type="submit" className="primary full" disabled={pending}>
        {pending ? "Saving…" : "Save goals"}
      </button>
    </form>
  );
}

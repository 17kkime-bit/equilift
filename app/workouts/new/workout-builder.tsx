"use client";

import { useActionState, useState } from "react";
import { epley } from "@/lib/fitness";
import type { Exercise } from "@/lib/workouts";
import { addExercise, saveWorkout } from "../actions";

export type LastSession = { date: string; sets: { reps: number; weight: number }[] };
type SetInput = { reps: string; weight: string };
type Block = { exerciseId: string; sets: SetInput[] };

const GROUPS = ["Chest", "Back", "Legs", "Shoulders", "Arms", "Core", "Other"];

export function WorkoutBuilder({
  exercises: initialExercises,
  last,
  today,
}: {
  exercises: Exercise[];
  last: Record<string, LastSession>;
  today: string;
}) {
  const [state, formAction, pending] = useActionState(saveWorkout, {});
  const [exercises, setExercises] = useState(initialExercises);
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [date, setDate] = useState(today);
  const [notes, setNotes] = useState("");
  const [picker, setPicker] = useState("");
  const [custom, setCustom] = useState({ open: false, name: "", group: "Other", error: "" });

  const byId = new Map(exercises.map((e) => [e.id, e]));

  function addBlock(exerciseId: string) {
    if (!exerciseId) return;
    const prev = last[exerciseId];
    const sets = prev
      ? prev.sets.map((s) => ({ reps: String(s.reps), weight: String(s.weight) }))
      : [{ reps: "", weight: "" }];
    setBlocks((b) => [...b, { exerciseId, sets }]);
    setPicker("");
  }

  function updateSet(bi: number, si: number, key: keyof SetInput, value: string) {
    setBlocks((b) =>
      b.map((blk, i) =>
        i !== bi ? blk : { ...blk, sets: blk.sets.map((s, j) => (j === si ? { ...s, [key]: value } : s)) },
      ),
    );
  }

  function addSet(bi: number) {
    setBlocks((b) =>
      b.map((blk, i) => (i !== bi ? blk : { ...blk, sets: [...blk.sets, { ...(blk.sets.at(-1) ?? { reps: "", weight: "" }) }] })),
    );
  }

  function removeSet(bi: number, si: number) {
    setBlocks((b) =>
      b
        .map((blk, i) => (i !== bi ? blk : { ...blk, sets: blk.sets.filter((_, j) => j !== si) }))
        .filter((blk) => blk.sets.length > 0),
    );
  }

  async function createCustom() {
    const result = await addExercise(custom.name, custom.group);
    if ("error" in result && result.error) {
      setCustom({ ...custom, error: result.error });
      return;
    }
    if ("exercise" in result && result.exercise) {
      const ex = result.exercise as Exercise;
      setExercises((list) => [...list, ex].sort((a, b) => a.name.localeCompare(b.name)));
      setCustom({ open: false, name: "", group: "Other", error: "" });
      addBlock(ex.id);
    }
  }

  const payload = JSON.stringify({
    performed_on: date,
    notes,
    exercises: blocks.map((b) => ({ exercise_id: b.exerciseId, sets: b.sets })),
  });

  return (
    <form action={formAction}>
      <input type="hidden" name="payload" value={payload} />

      <section className="card">
        <div className="field">
          <label htmlFor="date">Date</label>
          <input id="date" type="date" value={date} max={today} onChange={(e) => setDate(e.target.value)} required />
        </div>
      </section>

      {blocks.map((blk, bi) => {
        const ex = byId.get(blk.exerciseId);
        const prev = last[blk.exerciseId];
        return (
          <section className="card" key={bi}>
            <div className="card-head">
              <h2>{ex?.name ?? "Exercise"}</h2>
              <button type="button" className="link small" onClick={() => setBlocks((b) => b.filter((_, i) => i !== bi))}>
                Remove
              </button>
            </div>
            {prev && (
              <p className="hint" style={{ marginTop: -6, marginBottom: 10 }}>
                Last time ({prev.date}): {prev.sets.map((s) => `${s.reps}×${s.weight}`).join(", ")}
              </p>
            )}
            <div className="set-row set-head">
              <span className="num">Set</span>
              <span>Weight (lb)</span>
              <span>Reps</span>
              <span />
            </div>
            {blk.sets.map((s, si) => (
              <div className="set-row" key={si}>
                <span className="num">{si + 1}</span>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.5"
                  min={0}
                  aria-label={`Set ${si + 1} weight`}
                  value={s.weight}
                  onChange={(e) => updateSet(bi, si, "weight", e.target.value)}
                />
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={100}
                  aria-label={`Set ${si + 1} reps`}
                  value={s.reps}
                  onChange={(e) => updateSet(bi, si, "reps", e.target.value)}
                />
                <button type="button" className="link small" aria-label={`Remove set ${si + 1}`} onClick={() => removeSet(bi, si)}>
                  ✕
                </button>
              </div>
            ))}
            <div className="card-head" style={{ marginTop: 8, marginBottom: 0 }}>
              <button type="button" className="small" onClick={() => addSet(bi)}>
                + Add set
              </button>
              <span className="hint" style={{ margin: 0 }}>
                Best est. 1RM:{" "}
                {Math.max(0, ...blk.sets.map((s) => (Number(s.reps) > 0 ? epley(Number(s.weight), Number(s.reps)) : 0)))} lb
              </span>
            </div>
          </section>
        );
      })}

      <section className="card">
        <label htmlFor="picker">Add an exercise</label>
        <div className="row">
          <select id="picker" value={picker} onChange={(e) => addBlock(e.target.value)}>
            <option value="">Choose an exercise…</option>
            {GROUPS.map((g) => {
              const list = exercises.filter((e) => e.muscle_group === g);
              return list.length ? (
                <optgroup key={g} label={g}>
                  {list.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.name}
                      {e.user_id ? " (custom)" : ""}
                    </option>
                  ))}
                </optgroup>
              ) : null;
            })}
          </select>
        </div>
        {!custom.open ? (
          <button type="button" className="small" style={{ marginTop: 10 }} onClick={() => setCustom({ ...custom, open: true })}>
            + Custom exercise
          </button>
        ) : (
          <div style={{ marginTop: 12 }}>
            <div className="row">
              <input
                placeholder="Exercise name"
                aria-label="Custom exercise name"
                value={custom.name}
                maxLength={60}
                onChange={(e) => setCustom({ ...custom, name: e.target.value })}
              />
              <select aria-label="Muscle group" value={custom.group} onChange={(e) => setCustom({ ...custom, group: e.target.value })}>
                {GROUPS.map((g) => (
                  <option key={g}>{g}</option>
                ))}
              </select>
            </div>
            <div className="chips" style={{ marginTop: 8 }}>
              <button type="button" className="small primary" onClick={createCustom}>
                Add
              </button>
              <button type="button" className="small" onClick={() => setCustom({ open: false, name: "", group: "Other", error: "" })}>
                Cancel
              </button>
            </div>
            {custom.error && <p className="error">{custom.error}</p>}
          </div>
        )}
      </section>

      <section className="card">
        <label htmlFor="notes">Notes (optional)</label>
        <textarea id="notes" rows={2} maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </section>

      {state.error && <p className="error" role="alert">{state.error}</p>}
      <button type="submit" className="primary full" disabled={pending || blocks.length === 0}>
        {pending ? "Saving…" : "Save workout"}
      </button>
    </form>
  );
}

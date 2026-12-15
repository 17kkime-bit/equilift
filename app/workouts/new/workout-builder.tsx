"use client";

import { useActionState, useState } from "react";
import { epley } from "@/lib/fitness";
import { cardioSpec, formatCardio } from "@/lib/cardio";
import { isDumbbell, type Exercise, type Template, type TemplateCardio } from "@/lib/workouts";
import { addExercise, saveWorkout } from "../actions";

export type LastSession = { date: string; sets: { reps: number; weight: number }[] };
type SetInput = { reps: string; weight: string };
export type LastCardio = { date: string; entry: TemplateCardio };
type CardioInput = { minutes: string; distance: string; speed: string; incline: string; level: string; inclineOn: boolean };
/** A strength block has sets; a cardio block has one cardio entry instead. */
type Block = { exerciseId: string; sets: SetInput[]; cardio?: CardioInput };

const GROUPS = ["Chest", "Back", "Legs", "Shoulders", "Arms", "Cardio", "Core", "Other"];

const str = (n: number | null | undefined) => (n === null || n === undefined ? "" : String(n));
function cardioInput(c?: TemplateCardio): CardioInput {
  return {
    minutes: str(c?.minutes),
    distance: str(c?.distance),
    speed: str(c?.speed_mph),
    incline: str(c?.incline_pct),
    level: str(c?.level),
    inclineOn: Boolean(c?.incline_pct),
  };
}

export function WorkoutBuilder({
  exercises: initialExercises,
  last,
  lastCardio,
  today,
  templates,
  startWith,
}: {
  exercises: Exercise[];
  last: Record<string, LastSession>;
  lastCardio: Record<string, LastCardio>;
  today: string;
  templates: Template[];
  startWith?: string;
}) {
  const [state, formAction, pending] = useActionState(saveWorkout, {});
  const [exercises, setExercises] = useState(initialExercises);
  const initial = templates.find((t) => t.id === startWith);
  const [blocks, setBlocks] = useState<Block[]>(() => (initial ? templateBlocks(initial) : []));
  // Which saved workout this session started from, and whether to save today's numbers back to it.
  const [templateName, setTemplateName] = useState(initial?.name ?? "");
  const [saveTemplate, setSaveTemplate] = useState(Boolean(initial));
  const [loadedFrom, setLoadedFrom] = useState<string | null>(initial?.name ?? null);
  const [date, setDate] = useState(today);
  const [notes, setNotes] = useState("");
  const [picker, setPicker] = useState("");
  const [custom, setCustom] = useState({ open: false, name: "", group: "Other", error: "" });

  const byId = new Map(exercises.map((e) => [e.id, e]));

  /** Turns a saved workout into editable blocks, skipping exercises that no longer exist. */
  function templateBlocks(t: Template): Block[] {
    const known = new Set(initialExercises.map((e) => e.id));
    return t.exercises
      .filter((ex) => known.has(ex.exercise_id) && (ex.cardio || ex.sets.length > 0))
      .map((ex) =>
        ex.cardio
          ? { exerciseId: ex.exercise_id, sets: [], cardio: cardioInput(ex.cardio) }
          : {
              exerciseId: ex.exercise_id,
              sets: ex.sets.map((st) => ({ reps: String(st.reps), weight: String(st.weight) })),
            },
      );
  }

  function startFrom(t: Template) {
    if (blocks.length > 0 && !confirm(`Replace the exercises you've added with “${t.name}”?`)) return;
    setBlocks(templateBlocks(t));
    setTemplateName(t.name);
    setSaveTemplate(true);
    setLoadedFrom(t.name);
  }

  function addBlock(exerciseId: string, list: Exercise[] = exercises) {
    if (!exerciseId) return;
    if (list.find((e) => e.id === exerciseId)?.kind === "cardio") {
      setBlocks((b) => [...b, { exerciseId, sets: [], cardio: cardioInput(lastCardio[exerciseId]?.entry) }]);
      setPicker("");
      return;
    }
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
        .filter((blk) => blk.cardio || blk.sets.length > 0),
    );
  }

  function updateCardio(bi: number, patch: Partial<CardioInput>) {
    setBlocks((b) => b.map((blk, i) => (i !== bi || !blk.cardio ? blk : { ...blk, cardio: { ...blk.cardio, ...patch } })));
  }

  async function createCustom() {
    const result = await addExercise(custom.name, custom.group);
    if ("error" in result && result.error) {
      setCustom({ ...custom, error: result.error });
      return;
    }
    if ("exercise" in result && result.exercise) {
      const ex = result.exercise as Exercise;
      const next = [...exercises, ex].sort((a, b) => a.name.localeCompare(b.name));
      setExercises(next);
      setCustom({ open: false, name: "", group: "Other", error: "" });
      addBlock(ex.id, next);
    }
  }

  const payload = JSON.stringify({
    performed_on: date,
    notes,
    exercises: blocks.map((b) =>
      b.cardio
        ? {
            exercise_id: b.exerciseId,
            sets: [],
            cardio: {
              minutes: b.cardio.minutes,
              distance: b.cardio.distance,
              speed_mph: b.cardio.speed,
              incline_pct: b.cardio.inclineOn ? b.cardio.incline : "0",
              level: b.cardio.level,
            },
          }
        : { exercise_id: b.exerciseId, sets: b.sets },
    ),
    template_name: saveTemplate ? templateName.trim() : undefined,
  });
  const updatingExisting =
    saveTemplate && templates.some((t) => t.name.toLowerCase() === templateName.trim().toLowerCase());

  return (
    <form action={formAction}>
      <input type="hidden" name="payload" value={payload} />

      {templates.length > 0 && (
        <section className="card">
          <h2>Start from a saved workout</h2>
          <div className="chips">
            {templates.map((t) => (
              <button
                key={t.id}
                type="button"
                className={loadedFrom === t.name ? "active" : ""}
                onClick={() => startFrom(t)}
              >
                {t.name}
                <span className="muted" style={{ fontWeight: 400 }}> · {t.exercises.length} exercises</span>
              </button>
            ))}
          </div>
          {loadedFrom && (
            <p className="hint" style={{ marginBottom: 0 }}>
              Loaded “{loadedFrom}” with your numbers from last time. Change only what's different today.
            </p>
          )}
        </section>
      )}

      <section className="card">
        <div className="field">
          <label htmlFor="date">Date</label>
          <input id="date" type="date" value={date} max={today} onChange={(e) => setDate(e.target.value)} required />
        </div>
      </section>

      {blocks.map((blk, bi) => {
        const ex = byId.get(blk.exerciseId);
        if (blk.cardio) {
          const c = blk.cardio;
          const spec = cardioSpec(ex?.name);
          const prevC = lastCardio[blk.exerciseId];
          const preview = Number(c.minutes) > 0
            ? formatCardio(ex?.name, {
                minutes: Number(c.minutes),
                distance: Number(c.distance) || null,
                speed_mph: Number(c.speed) || null,
                incline_pct: c.inclineOn ? Number(c.incline) || null : null,
                level: Number(c.level) || null,
              })
            : null;
          return (
            <section className="card" key={bi}>
              <div className="card-head">
                <h2>
                  {ex?.name ?? "Cardio"} <span className="badge cardio-badge">Cardio</span>
                </h2>
                <button type="button" className="link small" onClick={() => setBlocks((b) => b.filter((_, i) => i !== bi))}>
                  Remove
                </button>
              </div>
              {prevC && (
                <p className="hint" style={{ marginTop: -6, marginBottom: 10 }}>
                  Last time ({prevC.date}): {formatCardio(ex?.name, { minutes: 0, ...prevC.entry })}
                </p>
              )}
              {spec.inclineToggle && (
                <div className="chips" style={{ marginBottom: 12 }} role="group" aria-label="Treadmill setting">
                  <button type="button" className={!c.inclineOn ? "active" : ""} onClick={() => updateCardio(bi, { inclineOn: false })}>
                    Flat
                  </button>
                  <button type="button" className={c.inclineOn ? "active" : ""} onClick={() => updateCardio(bi, { inclineOn: true })}>
                    Incline
                  </button>
                </div>
              )}
              <div className="cardio-grid">
                <div>
                  <label htmlFor={`min-${bi}`}>Minutes</label>
                  <input id={`min-${bi}`} type="number" inputMode="decimal" min={1} max={600} step="any"
                    value={c.minutes} onChange={(e) => updateCardio(bi, { minutes: e.target.value })} />
                </div>
                {spec.fields.includes("distance") && (
                  <div>
                    <label htmlFor={`dist-${bi}`}>Distance ({spec.unit === "yd" ? "yards" : "miles"})</label>
                    <input id={`dist-${bi}`} type="number" inputMode="decimal" min={0} step="any" placeholder="optional"
                      value={c.distance} onChange={(e) => updateCardio(bi, { distance: e.target.value })} />
                  </div>
                )}
                {spec.fields.includes("speed") && (
                  <div>
                    <label htmlFor={`speed-${bi}`}>Speed (mph)</label>
                    <input id={`speed-${bi}`} type="number" inputMode="decimal" min={0} max={30} step="0.1" placeholder="e.g. 3.0"
                      value={c.speed} onChange={(e) => updateCardio(bi, { speed: e.target.value })} />
                  </div>
                )}
                {spec.fields.includes("incline") && c.inclineOn && (
                  <div>
                    <label htmlFor={`incline-${bi}`}>Incline (%)</label>
                    <input id={`incline-${bi}`} type="number" inputMode="decimal" min={0} max={40} step="0.5" placeholder="e.g. 12"
                      value={c.incline} onChange={(e) => updateCardio(bi, { incline: e.target.value })} />
                  </div>
                )}
                {spec.fields.includes("level") && (
                  <div>
                    <label htmlFor={`level-${bi}`}>Level</label>
                    <input id={`level-${bi}`} type="number" inputMode="numeric" min={1} max={30} step={1} placeholder="1–20"
                      value={c.level} onChange={(e) => updateCardio(bi, { level: e.target.value })} />
                  </div>
                )}
              </div>
              {preview && <p className="hint" style={{ marginBottom: 0 }}>{preview}</p>}
            </section>
          );
        }
        const prev = last[blk.exerciseId];
        const perHand = isDumbbell(ex?.name);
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
                {perHand ? " (lb each dumbbell)" : ""}
              </p>
            )}
            <div className="set-row set-head">
              <span className="num">Set</span>
              <span>
                Weight (lb)
                {perHand && <span className="per-hand"> each dumbbell</span>}
              </span>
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
                  aria-label={`Set ${si + 1} weight${perHand ? ", for each dumbbell" : ""}`}
                  placeholder={perHand ? "per hand" : undefined}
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
                      {isDumbbell(e.name) ? " (each dumbbell)" : ""}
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

      <section className="card">
        <label className="checkbox" style={{ marginBottom: saveTemplate ? 10 : 0 }}>
          <input type="checkbox" checked={saveTemplate} onChange={(e) => setSaveTemplate(e.target.checked)} />
          {loadedFrom ? `Update “${loadedFrom}” with today's numbers` : "Save this as a reusable workout"}
        </label>
        {saveTemplate && (
          <div className="field" style={{ marginBottom: 0 }}>
            <label htmlFor="template-name">Workout name</label>
            <input
              id="template-name"
              placeholder="e.g. Push Day, Leg Day"
              maxLength={40}
              value={templateName}
              onChange={(e) => setTemplateName(e.target.value)}
            />
            <p className="hint" style={{ marginBottom: 0 }}>
              {updatingExisting
                ? "This replaces the saved version with today's exercises and numbers."
                : "Next time, pick it under “Start from a saved workout” and just adjust the weights."}
            </p>
          </div>
        )}
      </section>

      {state.error && <p className="error" role="alert">{state.error}</p>}
      <button
        type="submit"
        className="primary full"
        disabled={pending || blocks.length === 0 || (saveTemplate && !templateName.trim())}
      >
        {pending ? "Saving…" : "Save workout"}
      </button>
    </form>
  );
}

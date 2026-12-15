"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { MEDITATION_TYPES, type MeditationType } from "@/lib/fitness";
import { saveSession } from "./actions";

const LENGTHS = [3, 5, 10];

// Breathing pattern per session: seconds for each phase.
const PATTERNS: Record<MeditationType, { label: string; secs: number; grow: boolean }[]> = {
  breathing: [
    { label: "Breathe in", secs: 4, grow: true },
    { label: "Hold", secs: 4, grow: true },
    { label: "Breathe out", secs: 4, grow: false },
    { label: "Hold", secs: 4, grow: false },
  ],
  body_scan: [
    { label: "Breathe in", secs: 4, grow: true },
    { label: "Breathe out", secs: 6, grow: false },
  ],
  recovery: [
    { label: "Breathe in", secs: 4, grow: true },
    { label: "Breathe out", secs: 6, grow: false },
  ],
  sleep: [
    { label: "Breathe in", secs: 4, grow: true },
    { label: "Hold", secs: 7, grow: true },
    { label: "Breathe out", secs: 8, grow: false },
  ],
};

const PROMPTS: Record<MeditationType, string[]> = {
  breathing: [
    "Sit comfortably and let your shoulders drop.",
    "Follow the circle: in, hold, out, hold.",
    "If your mind wanders, gently come back to the count.",
    "Notice the air feeling cool on the way in and warm on the way out.",
    "Keep the breath slow and even. There is nothing else to do.",
  ],
  body_scan: [
    "Close your eyes and notice where your body touches the chair or floor.",
    "Bring your attention to your feet. Let them soften.",
    "Move up to your legs and hips. Release any tension you find.",
    "Notice your stomach and chest rising and falling.",
    "Relax your hands, arms, and shoulders.",
    "Soften your jaw, your eyes, and your forehead.",
    "Feel your whole body at once, calm and heavy.",
  ],
  recovery: [
    "Great work today. Let your heart rate settle.",
    "Breathe out longer than you breathe in. It tells your body to recover.",
    "Scan the muscles you just trained and let them relax.",
    "Notice the warmth in your muscles. That is progress.",
    "Keep breathing slowly. Recovery is where strength is built.",
  ],
  sleep: [
    "Get comfortable and let the day go.",
    "In for 4, hold for 7, out for 8.",
    "Let each long breath out make you heavier.",
    "If a thought shows up, let it float past.",
    "Let your breathing slow down on its own.",
  ],
};

type Phase = "setup" | "running" | "rate" | "done";

function Scale({ value, onChange, label }: { value: number; onChange: (n: number) => void; label: string }) {
  return (
    <div className="field">
      <label>{label}</label>
      <div className="scale" role="radiogroup" aria-label={label}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={value === n} className={value === n ? "active" : ""} onClick={() => onChange(n)}>
            {n}
          </button>
        ))}
      </div>
      <p className="hint">1 = very calm · 5 = very stressed</p>
    </div>
  );
}

export function MeditationSession({ initialType, initialMinutes }: { initialType: MeditationType; initialMinutes: number }) {
  const [phase, setPhase] = useState<Phase>("setup");
  const [type, setType] = useState<MeditationType>(initialType);
  const [minutes, setMinutes] = useState(initialMinutes);
  const [before, setBefore] = useState(0);
  const [after, setAfter] = useState(0);
  const [elapsed, setElapsed] = useState(0); // ms
  const [paused, setPaused] = useState(false);
  const [error, setError] = useState("");
  const [saving, startSave] = useTransition();
  const startRef = useRef(0);
  const carriedRef = useRef(0);

  const total = minutes * 60 * 1000;

  useEffect(() => {
    if (phase !== "running" || paused) return;
    startRef.current = Date.now();
    const id = setInterval(() => {
      const e = carriedRef.current + Date.now() - startRef.current;
      setElapsed(e);
      if (e >= total) {
        clearInterval(id);
        setPhase("rate");
      }
    }, 200);
    return () => {
      clearInterval(id);
      carriedRef.current += Date.now() - startRef.current;
    };
  }, [phase, paused, total]);

  function start() {
    carriedRef.current = 0;
    setElapsed(0);
    setPaused(false);
    setPhase("running");
  }

  function save() {
    setError("");
    startSave(async () => {
      const r = await saveSession({ type, minutes: Math.max(0.1, elapsed / 60000), stressBefore: before, stressAfter: after });
      if (r.error) setError(r.error);
      else setPhase("done");
    });
  }

  if (phase === "setup") {
    return (
      <section className="card">
        <h2>Start a session</h2>
        <div className="field">
          <label>Session</label>
          <div className="chips">
            {(Object.keys(MEDITATION_TYPES) as MeditationType[]).map((t) => (
              <button key={t} type="button" className={type === t ? "active" : ""} onClick={() => setType(t)}>
                {MEDITATION_TYPES[t]}
              </button>
            ))}
          </div>
        </div>
        <div className="field">
          <label>Length</label>
          <div className="chips">
            {LENGTHS.map((m) => (
              <button key={m} type="button" className={minutes === m ? "active" : ""} onClick={() => setMinutes(m)}>
                {m} min
              </button>
            ))}
          </div>
        </div>
        <Scale label="How stressed do you feel right now?" value={before} onChange={setBefore} />
        <button type="button" className="primary full" disabled={!before} onClick={start}>
          Begin
        </button>
      </section>
    );
  }

  if (phase === "running") {
    const pattern = PATTERNS[type];
    const cycle = pattern.reduce((s, p) => s + p.secs, 0) * 1000;
    let t = elapsed % cycle;
    let current = pattern[0];
    for (const p of pattern) {
      if (t < p.secs * 1000) { current = p; break; }
      t -= p.secs * 1000;
    }
    const prompts = PROMPTS[type];
    const prompt = prompts[Math.min(prompts.length - 1, Math.floor((elapsed / total) * prompts.length))];
    const left = Math.max(0, Math.ceil((total - elapsed) / 1000));

    return (
      <section className="card">
        <div className="breath-wrap">
          <div
            className={`breath${current.grow ? " in" : ""}`}
            style={{ transitionDuration: `${current.secs}s` }}
            aria-hidden="true"
          />
          <div className="breath-phase" aria-live="polite">{paused ? "Paused" : current.label}</div>
          <div className="timer">{Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</div>
          <p className="prompt">{prompt}</p>
          <div className="chips">
            <button type="button" onClick={() => setPaused((p) => !p)}>{paused ? "Resume" : "Pause"}</button>
            <button type="button" onClick={() => setPhase("rate")}>Finish early</button>
          </div>
        </div>
      </section>
    );
  }

  if (phase === "rate") {
    return (
      <section className="card">
        <h2>Nice work 🧘</h2>
        <p className="muted" style={{ marginTop: 0 }}>
          {MEDITATION_TYPES[type]} · {Math.max(1, Math.round(elapsed / 60000))} min
        </p>
        <Scale label="How stressed do you feel now?" value={after} onChange={setAfter} />
        {error && <p className="error" role="alert">{error}</p>}
        <button type="button" className="primary full" disabled={!after || saving} onClick={save}>
          {saving ? "Saving…" : "Save session"}
        </button>
      </section>
    );
  }

  const change = before - after;
  return (
    <section className="card">
      <h2>Session saved ✓</h2>
      <p style={{ marginTop: 0 }}>
        Stress {before} → {after}
        {change > 0 ? ` · down ${change} point${change > 1 ? "s" : ""}. 🎉` : change < 0 ? "" : " · holding steady."}
      </p>
      <button type="button" className="full" onClick={() => { setBefore(0); setAfter(0); setPhase("setup"); }}>
        Start another
      </button>
    </section>
  );
}

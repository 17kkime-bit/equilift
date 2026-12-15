"use client";

import { useEffect, useRef, useState, useTransition, type CSSProperties, type ReactNode } from "react";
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

// Each session type gets its own color for the breathing flower.
const SESSION_COLORS: Record<MeditationType, string> = {
  breathing: "#14b8a6",
  body_scan: "#8b7cf6",
  recovery: "#e2617a",
  sleep: "#5b6ee8",
};

/**
 * Six overlapping petals that open as you breathe in and close as you breathe out,
 * with a ring around them that fills up over the whole session.
 */
function BreathFlower({
  b = 0,
  progress,
  rippleKey,
  idle = false,
  children,
}: {
  b?: number;
  progress: number;
  rippleKey: string | null;
  idle?: boolean;
  children?: ReactNode;
}) {
  const r = 124;
  const circumference = 2 * Math.PI * r;
  return (
    <div
      className={`flower-wrap${idle ? " idle" : ""}`}
      style={idle ? undefined : ({ "--b": b } as CSSProperties)}
      aria-hidden={idle || undefined}
    >
      {!idle && (
        <svg className="flower-ring" viewBox="0 0 260 260" aria-hidden="true">
          <circle className="track" cx="130" cy="130" r={r} />
          <circle
            className="prog"
            cx="130"
            cy="130"
            r={r}
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - Math.min(1, progress))}
          />
        </svg>
      )}
      <div className="flower-glow" />
      {rippleKey && <div key={rippleKey} className="ripple" />}
      <div className="flower">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="petal" style={{ "--i": i } as CSSProperties} />
        ))}
      </div>
      {children && <div className="flower-center">{children}</div>}
    </div>
  );
}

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
    // Runs every animation frame so the breathing flower moves smoothly and stops exactly when paused.
    let raf = 0;
    const tick = () => {
      const e = carriedRef.current + Date.now() - startRef.current;
      setElapsed(e);
      if (e >= total) {
        setPhase("rate");
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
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
        <div className="breath-preview" style={{ "--petal": SESSION_COLORS[type] } as CSSProperties}>
          <BreathFlower idle progress={0} rippleKey={null} />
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
    const cycle = pattern.reduce((sum, p) => sum + p.secs, 0) * 1000;
    const cycleCount = Math.floor(elapsed / cycle);
    let t = elapsed % cycle;
    let index = 0;
    for (let i = 0; i < pattern.length; i++) {
      if (t < pattern[i].secs * 1000) { index = i; break; }
      t -= pattern[i].secs * 1000;
    }
    const current = pattern[index];
    const progressInPhase = Math.min(1, t / (current.secs * 1000));
    const eased = 0.5 - 0.5 * Math.cos(Math.PI * progressInPhase);
    // b = how "full" the breath is, from 0 (empty) to 1 (full).
    const b = current.label === "Breathe in" ? eased : current.label === "Breathe out" ? 1 - eased : current.grow ? 1 : 0;
    const phaseSecsLeft = Math.max(1, Math.ceil(current.secs - t / 1000));
    const prompts = PROMPTS[type];
    const prompt = prompts[Math.min(prompts.length - 1, Math.floor((elapsed / total) * prompts.length))];
    const left = Math.max(0, Math.ceil((total - elapsed) / 1000));

    return (
      <section className="card breath-card" style={{ "--petal": SESSION_COLORS[type] } as CSSProperties}>
        <BreathFlower b={b} progress={elapsed / total} rippleKey={current.label === "Breathe in" ? `${cycleCount}-${index}` : null}>
          <div className="phase">{paused ? "Paused" : current.label}</div>
          {!paused && <div className="count">{phaseSecsLeft}</div>}
        </BreathFlower>
        <div className="breath-steps" aria-hidden="true">
          {pattern.map((p, i) => (
            <span key={i} className={i === index ? "active" : ""}>
              {(([w]) => w.toUpperCase())(p.label.replace("Breathe ", ""))}{p.label.replace("Breathe ", "").slice(1)} {p.secs}s
            </span>
          ))}
        </div>
        <div className="timer" aria-label={`${Math.floor(left / 60)} minutes ${left % 60} seconds left`}>
          {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
        </div>
        <p className="prompt" aria-live="polite">{prompt}</p>
        <div className="chips" style={{ justifyContent: "center" }}>
          <button type="button" onClick={() => setPaused((p) => !p)}>{paused ? "Resume" : "Pause"}</button>
          <button type="button" onClick={() => setPhase("rate")}>Finish early</button>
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

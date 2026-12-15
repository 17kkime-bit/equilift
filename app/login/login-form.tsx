"use client";

import { useActionState, useState } from "react";
import { authenticate, type AuthState } from "./actions";

export function LoginForm() {
  const [mode, setMode] = useState<AuthState["mode"]>("login");
  const [state, formAction, pending] = useActionState(authenticate, { mode: "login" });
  const isSignup = mode === "signup";
  // Only show an error that belongs to the tab currently shown.
  const error = state.mode === mode ? state.error : undefined;

  return (
    <section className="card">
      <div className="tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={!isSignup}
          className={!isSignup ? "active" : ""}
          onClick={() => setMode("login")}
        >
          Log in
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={isSignup}
          className={isSignup ? "active" : ""}
          onClick={() => setMode("signup")}
        >
          Create account
        </button>
      </div>

      <form action={formAction}>
        <input type="hidden" name="mode" value={mode} />
        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" autoComplete="email" required />
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete={isSignup ? "new-password" : "current-password"}
            minLength={isSignup ? 6 : undefined}
            required
          />
          {isSignup && <p className="hint">At least 6 characters.</p>}
        </div>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="primary full" disabled={pending}>
          {pending ? "Please wait…" : isSignup ? "Create account" : "Log in"}
        </button>
      </form>
    </section>
  );
}

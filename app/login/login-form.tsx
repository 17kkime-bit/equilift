"use client";

import { useActionState, useState } from "react";
import { authenticate, type AuthState } from "./actions";

export function LoginForm() {
  const [mode, setMode] = useState<AuthState["mode"]>("login");
  const [state, formAction, pending] = useActionState(authenticate, { mode: "login" });
  const isSignup = mode === "signup";
  // Only show an error that belongs to the tab currently shown.
  const error = state.mode === mode ? state.error : undefined;
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [triedSubmit, setTriedSubmit] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const passwordType = showPassword ? "text" : "password";
  const mismatch = isSignup && confirm.length > 0 && confirm !== password;
  // Show the mismatch message once they've typed a full-length confirmation or pressed submit.
  const showMismatch = mismatch && (triedSubmit || confirm.length >= password.length);

  function checkBeforeSubmit(e: React.FormEvent<HTMLFormElement>) {
    if (isSignup && password !== confirm) {
      e.preventDefault();
      setTriedSubmit(true);
    }
  }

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

      <form action={formAction} onSubmit={checkBeforeSubmit}>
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
            type={passwordType}
            autoComplete={isSignup ? "new-password" : "current-password"}
            minLength={isSignup ? 6 : undefined}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {isSignup && <p className="hint">At least 6 characters.</p>}
        </div>
        {isSignup && (
          <div className="field">
            <label htmlFor="confirm">Confirm password</label>
            <input
              id="confirm"
              name="confirm"
              type={passwordType}
              autoComplete="new-password"
              required
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              aria-invalid={showMismatch}
              aria-describedby="confirm-status"
            />
            <p id="confirm-status" className={showMismatch ? "error" : "hint"} role={showMismatch ? "alert" : undefined}>
              {showMismatch
                ? "Passwords don’t match."
                : confirm.length > 0 && !mismatch
                  ? "✓ Passwords match."
                  : "Type the same password again."}
            </p>
          </div>
        )}
        <label className="checkbox">
          <input type="checkbox" checked={showPassword} onChange={(e) => setShowPassword(e.target.checked)} />
          Show password
        </label>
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

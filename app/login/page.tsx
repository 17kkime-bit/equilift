import type { Metadata } from "next";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Log in · Equilift" };

export default function LoginPage() {
  return (
    <main>
      <h1 className="brand-title">Equilift</h1>
      <p className="subtitle">
        Lifting, macros, and meditation in one place. Log in or create a free account to start.
      </p>
      <LoginForm />
    </main>
  );
}

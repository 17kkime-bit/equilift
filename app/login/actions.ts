"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type AuthState = { error?: string; mode: "login" | "signup" };

export async function authenticate(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const mode = formData.get("mode") === "signup" ? "signup" : "login";
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { mode, error: "Enter your email and password." };
  }
  if (mode === "signup" && password.length < 6) {
    return { mode, error: "Password must be at least 6 characters." };
  }
  if (mode === "signup" && password !== String(formData.get("confirm") ?? "")) {
    return { mode, error: "Passwords don’t match." };
  }

  const supabase = await createClient();

  if (mode === "signup") {
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) return { mode, error: error.message };
    if (!data.session) {
      // Supabase only skips the session when it is waiting for email confirmation.
      return {
        mode,
        error:
          "Account created, but Supabase is set to require email confirmation. " +
          "Turn off “Confirm email” in Authentication → Sign In / Providers → Email, then log in.",
      };
    }
    // New accounts set their body stats and goal first.
    redirect("/goals");
  } else {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { mode, error: error.message };
  }

  redirect("/");
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

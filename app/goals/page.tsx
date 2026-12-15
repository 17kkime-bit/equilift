import type { Metadata } from "next";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/profile";
import { GoalsForm } from "./goals-form";

export const metadata: Metadata = { title: "Goals · Equilift" };

export default function GoalsPage() {
  return (
    <main>
      <h1>Goals</h1>
      <p className="subtitle">Your body stats set your daily calorie and macro targets. Update them any time.</p>
      <Suspense fallback={<p className="hint">Loading…</p>}>
        <GoalsLoader />
      </Suspense>
    </main>
  );
}

async function GoalsLoader() {
  const supabase = await createClient();
  const profile = await getProfile(supabase);
  return <GoalsForm profile={profile} />;
}

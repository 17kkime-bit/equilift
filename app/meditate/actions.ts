"use server";

import { createClient } from "@/lib/supabase/server";
import { todayISO } from "@/lib/dates";
import { MEDITATION_TYPES } from "@/lib/fitness";
import { refresh } from "next/cache";

export async function saveSession(input: {
  type: string;
  minutes: number;
  stressBefore: number;
  stressAfter: number;
}): Promise<{ error?: string }> {
  if (!(input.type in MEDITATION_TYPES)) return { error: "Unknown session type." };
  const minutes = Math.round(Number(input.minutes) * 10) / 10;
  if (!(minutes >= 0.1 && minutes <= 60)) return { error: "Session length looks wrong." };
  const before = Math.round(Number(input.stressBefore));
  const after = Math.round(Number(input.stressAfter));
  if (!(before >= 1 && before <= 5 && after >= 1 && after <= 5)) return { error: "Rate stress from 1 to 5." };

  const supabase = await createClient();
  const { error } = await supabase.from("meditation_sessions").insert({
    done_on: todayISO(),
    session_type: input.type,
    minutes,
    stress_before: before,
    stress_after: after,
  });
  if (error) return { error: error.message };
  refresh();
  return {};
}

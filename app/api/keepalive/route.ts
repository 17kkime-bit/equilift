import { createClient } from "@supabase/supabase-js";
import { connection } from "next/server";
import { supabaseEnv } from "@/lib/supabase/env";

/**
 * Keeps the free Supabase project from pausing (it pauses after 7 days with no activity).
 * Vercel calls this once a day (see vercel.json). It runs one tiny read query.
 * No user data is returned: logged-out requests can't read any rows.
 */
export async function GET() {
  await connection();
  const { url, key } = supabaseEnv();
  const supabase = createClient(url, key, { auth: { persistSession: false } });
  const { error } = await supabase.from("exercises").select("id", { head: true, count: "exact" });
  return Response.json(
    { ok: !error, checkedAt: new Date().toISOString(), ...(error ? { error: error.message } : {}) },
    { status: error ? 500 : 200 },
  );
}

import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { supabaseServer } from "@/lib/supabase/server";

/** Klien membawa cookie sesi user, jadi RLS berlaku sebagai user yang login. */
export async function db(): Promise<SupabaseClient> {
  return supabaseServer();
}

/** Lempar error Supabase dengan konteks, kembalikan data kalau sukses. */
export function unwrap<T>(res: { data: T; error: { message: string } | null }, ctx: string): T {
  if (res.error) throw new Error(`${ctx}: ${res.error.message}`);
  return res.data;
}

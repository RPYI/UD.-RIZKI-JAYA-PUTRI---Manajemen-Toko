import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Repo } from "./types";
import type { Row, Stok, TableName } from "@/lib/types";

let client: SupabaseClient | null = null;

function db(): SupabaseClient {
  if (client) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    throw new Error(
      "DATA_MODE=supabase but NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY missing",
    );
  }
  client = createClient(url, key, { auth: { persistSession: false } });
  return client;
}

function unwrap<T>(res: { data: T; error: { message: string } | null }, ctx: string): T {
  if (res.error) throw new Error(`${ctx}: ${res.error.message}`);
  return res.data;
}

export const supabaseRepo: Repo = {
  mode: "supabase",

  async list<T = Row>(table: TableName) {
    return unwrap(await db().from(table).select("*"), `list ${table}`) as T[];
  },

  async get<T = Row>(table: TableName, id: string) {
    const res = await db().from(table).select("*").eq("id", id).maybeSingle();
    return unwrap(res, `get ${table}`) as T | null;
  },

  async insert<T = Row>(table: TableName, row: Record<string, unknown>) {
    const res = await db().from(table).insert(row).select().single();
    return unwrap(res, `insert ${table}`) as T;
  },

  async update<T = Row>(table: TableName, id: string, patch: Record<string, unknown>) {
    const res = await db().from(table).update(patch).eq("id", id).select().single();
    return unwrap(res, `update ${table}`) as T;
  },

  async remove(table: TableName, id: string) {
    const res = await db().from(table).delete().eq("id", id);
    if (res.error) throw new Error(`remove ${table}: ${res.error.message}`);
  },

  async listStok(cabangId?: string): Promise<Stok[]> {
    let q = db().from("stok").select("*");
    if (cabangId) q = q.eq("cabang_id", cabangId);
    return unwrap(await q, "list stok") as Stok[];
  },

  async upsertStok(row: Stok) {
    const res = await db()
      .from("stok")
      .upsert(row, { onConflict: "produk_id,cabang_id" });
    if (res.error) throw new Error(`upsert stok: ${res.error.message}`);
  },

  async getSetting<T = unknown>(key: string): Promise<T | null> {
    const res = await db().from("pengaturan").select("value").eq("key", key).maybeSingle();
    const data = unwrap(res, "get pengaturan") as { value: T } | null;
    return data ? data.value : null;
  },

  async setSetting(key: string, value: unknown) {
    const res = await db()
      .from("pengaturan")
      .upsert({ key, value, updated_at: new Date().toISOString() });
    if (res.error) throw new Error(`set pengaturan: ${res.error.message}`);
  },
};

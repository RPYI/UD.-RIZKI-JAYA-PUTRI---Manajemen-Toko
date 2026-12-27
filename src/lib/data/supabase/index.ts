import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { supabaseServer } from "@/lib/supabase/server";
import type { OperasiData, Repo } from "../contracts";
import { buatOperasi } from "../operasi";
import type { Row, Stok, TableName } from "@/lib/types";

/** Klien membawa cookie sesi user, jadi RLS berlaku sebagai user yang login. */
async function db(): Promise<SupabaseClient> {
  return supabaseServer();
}

function unwrap<T>(res: { data: T; error: { message: string } | null }, ctx: string): T {
  if (res.error) throw new Error(`${ctx}: ${res.error.message}`);
  return res.data;
}

const dasar: Omit<Repo, keyof OperasiData> = {
  mode: "supabase",

  async getById<T = Row>(table: TableName, id: string) {
    return this.get<T>(table, id);
  },

  async list<T = Row>(table: TableName) {
    return unwrap(await (await db()).from(table).select("*"), `list ${table}`) as T[];
  },

  async get<T = Row>(table: TableName, id: string) {
    const res = await (await db()).from(table).select("*").eq("id", id).maybeSingle();
    return unwrap(res, `get ${table}`) as T | null;
  },

  async create<T = Row>(table: TableName, row: Record<string, unknown>) {
    const res = await (await db()).from(table).insert(row).select().single();
    return unwrap(res, `insert ${table}`) as T;
  },

  async update<T = Row>(table: TableName, id: string, patch: Record<string, unknown>) {
    const res = await (await db()).from(table).update(patch).eq("id", id).select().single();
    return unwrap(res, `update ${table}`) as T;
  },

  async remove(table: TableName, id: string) {
    const res = await (await db()).from(table).delete().eq("id", id);
    if (res.error) throw new Error(`remove ${table}: ${res.error.message}`);
  },

  async resetSeed() {
    throw new Error("resetSeed hanya untuk mode local");
  },

  async listStok(cabangId?: string): Promise<Stok[]> {
    let q = (await db()).from("stok").select("*");
    if (cabangId) q = q.eq("cabang_id", cabangId);
    return unwrap(await q, "list stok") as Stok[];
  },

  async upsertStok(row: Stok) {
    const res = await (await db())
      .from("stok")
      .upsert(row, { onConflict: "produk_id,cabang_id" });
    if (res.error) throw new Error(`upsert stok: ${res.error.message}`);
  },

  async getSetting<T = unknown>(key: string): Promise<T | null> {
    const res = await (await db()).from("pengaturan").select("value").eq("key", key).maybeSingle();
    const data = unwrap(res, "get pengaturan") as { value: T } | null;
    return data ? data.value : null;
  },

  async setSetting(key: string, value: unknown) {
    const res = await (await db())
      .from("pengaturan")
      .upsert({ key, value, updated_at: new Date().toISOString() });
    if (res.error) throw new Error(`set pengaturan: ${res.error.message}`);
  },
};

const operasi = buatOperasi(dasar, (row) => dasar.upsertStok(row));

export const supabaseRepo: Repo = { ...dasar, ...operasi };

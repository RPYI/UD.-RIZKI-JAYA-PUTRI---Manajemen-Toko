import "server-only";

import { randomUUID } from "node:crypto";
import type { OperasiData, Repo } from "../contracts";
import { buatOperasi } from "../operasi";
import type { Row, Stok, TableName } from "@/lib/types";
import { load, resetStore, rows, save } from "./store";

const dasar: Omit<Repo, keyof OperasiData> = {
  mode: "local",

  async getById<T = Row>(table: TableName, id: string) {
    return this.get<T>(table, id);
  },

  async list<T = Row>(table: TableName) {
    const db = await load();
    return structuredClone(rows(db, table)) as T[];
  },

  async get<T = Row>(table: TableName, id: string) {
    const db = await load();
    const row = rows(db, table).find((r) => r.id === id);
    return row ? (structuredClone(row) as T) : null;
  },

  async create<T = Row>(table: TableName, row: Record<string, unknown>) {
    const db = await load();
    const created = { id: randomUUID(), created_at: new Date().toISOString(), ...row };
    rows(db, table).push(created);
    await save(db);
    return structuredClone(created) as T;
  },

  async update<T = Row>(table: TableName, id: string, patch: Record<string, unknown>) {
    const db = await load();
    const list = rows(db, table);
    const i = list.findIndex((r) => r.id === id);
    if (i === -1) throw new Error(`${table} ${id} tidak ditemukan`);
    list[i] = { ...list[i], ...patch, id };
    await save(db);
    return structuredClone(list[i]) as T;
  },

  async remove(table: TableName, id: string) {
    const db = await load();
    const list = rows(db, table);
    const i = list.findIndex((r) => r.id === id);
    if (i === -1) return;
    list.splice(i, 1);
    await save(db);
  },

  async resetSeed() {
    await resetStore();
  },

  async listStok(cabangId?: string): Promise<Stok[]> {
    const db = await load();
    const list = rows(db, "stok") as unknown as Stok[];
    return structuredClone(cabangId ? list.filter((s) => s.cabang_id === cabangId) : list);
  },

  async upsertStok(row: Stok) {
    const db = await load();
    const list = rows(db, "stok");
    const i = list.findIndex(
      (s) => s.produk_id === row.produk_id && s.cabang_id === row.cabang_id,
    );
    if (i === -1) list.push({ ...row });
    else list[i] = { ...row };
    await save(db);
  },

  async getSetting<T = unknown>(key: string): Promise<T | null> {
    const db = await load();
    const row = rows(db, "pengaturan").find((r) => r.key === key);
    return row ? (structuredClone(row.value) as T) : null;
  },

  async setSetting(key: string, value: unknown) {
    const db = await load();
    const list = rows(db, "pengaturan");
    const i = list.findIndex((r) => r.key === key);
    if (i === -1) list.push({ key, value });
    else list[i] = { key, value };
    await save(db);
  },
};

const operasi = buatOperasi(dasar, (row) => dasar.upsertStok(row));

/** Repositori mode local: file JSON `.data/db.json`. */
export const localRepo: Repo = { ...dasar, ...operasi };

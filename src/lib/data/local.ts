import "server-only";
// brand: UD. RIZKI JAYA PUTRI

import { promises as fs } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { SEED } from "./seed";
import type { OperasiData, Repo } from "./contracts";
import { buatOperasi } from "./operasi";
import type { Row, Stok, TableName } from "@/lib/types";

type Db = Record<string, Record<string, unknown>[]>;

const DB_PATH = path.join(process.cwd(), ".data", "db.json");

let cache: Db | null = null;

async function load(): Promise<Db> {
  if (cache) return cache;
  try {
    cache = JSON.parse(await fs.readFile(DB_PATH, "utf8")) as Db;
  } catch {
    cache = structuredClone(SEED) as unknown as Db;
    await save(cache);
  }
  return cache;
}

async function save(db: Db) {
  await fs.mkdir(path.dirname(DB_PATH), { recursive: true });
  await fs.writeFile(DB_PATH, JSON.stringify(db, null, 2), "utf8");
}

function rows(db: Db, table: string) {
  db[table] ??= [];
  return db[table];
}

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
    cache = structuredClone(SEED) as unknown as Db;
    await save(cache);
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

export const localRepo: Repo = { ...dasar, ...operasi };

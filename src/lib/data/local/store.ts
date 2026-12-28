import "server-only";

import { promises as fs } from "node:fs";
import path from "node:path";
import { SEED } from "../seed";

/** Struktur file penyimpanan lokal: nama tabel -> baris. */
export type Db = Record<string, Record<string, unknown>[]>;

const DB_PATH = path.join(process.cwd(), ".data", "db.json");

// Cache in-memory level modul: satu kali baca file per proses, dipakai ulang lintas request.
let cache: Db | null = null;
let revisi = 0;

/** Naikkan setiap ada mutasi (create/update/remove/resetSeed/import). */
export function versiCache() {
  return revisi;
}

/** Paksa baca ulang file pada load() berikutnya (dipakai setelah import/restore manual). */
export function invalidate() {
  cache = null;
  revisi += 1;
}

/** Baca database JSON; kalau file belum ada, buat dari seed. */
export async function load(): Promise<Db> {
  if (cache) return cache;
  try {
    cache = JSON.parse(await fs.readFile(DB_PATH, "utf8")) as Db;
  } catch {
    cache = structuredClone(SEED) as unknown as Db;
    await save(cache);
  }
  return cache;
}

export async function save(db: Db) {
  revisi += 1;
  await fs.mkdir(path.dirname(DB_PATH), { recursive: true });
  await fs.writeFile(DB_PATH, JSON.stringify(db, null, 2), "utf8");
}

/** Ambil array baris satu tabel, bikin kalau belum ada. */
export function rows(db: Db, table: string) {
  db[table] ??= [];
  return db[table];
}

/** Ganti seluruh isi database dengan seed awal. */
export async function resetStore() {
  cache = structuredClone(SEED) as unknown as Db;
  await save(cache);
}

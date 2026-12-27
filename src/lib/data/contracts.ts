import type { Row, Stok, TableName } from "@/lib/types";

export type DataMode = "local" | "supabase";

/**
 * Kontrak CRUD dasar. Semua adapter data (local JSON, localStorage, Supabase)
 * wajib memenuhi bentuk ini supaya halaman tidak berubah saat mode diganti.
 */
export interface CrudStore {
  list<T = Row>(table: TableName): Promise<T[]>;
  get<T = Row>(table: TableName, id: string): Promise<T | null>;
  create<T = Row>(table: TableName, data: Record<string, unknown>): Promise<T>;
  update<T = Row>(table: TableName, id: string, patch: Record<string, unknown>): Promise<T>;
  remove(table: TableName, id: string): Promise<void>;
  /** Kembalikan data lokal ke seed awal. Hanya berlaku di mode local. */
  resetSeed(): Promise<void>;
}

/**
 * Kontrak lengkap data layer. Semua halaman dan service memakai ini,
 * jadi ganti mode cukup lewat env DATA_MODE.
 */
export interface Repo extends CrudStore {
  mode: DataMode;
  /** stok pakai primary key gabungan (produk_id, cabang_id) */
  listStok(cabangId?: string): Promise<Stok[]>;
  upsertStok(row: Stok): Promise<void>;
  /** tabel pengaturan: key -> value jsonb */
  getSetting<T = unknown>(key: string): Promise<T | null>;
  setSetting(key: string, value: unknown): Promise<void>;
}

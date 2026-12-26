import type { Row, Stok, TableName } from "@/lib/types";

export type DataMode = "local" | "supabase";

/**
 * Kontrak data layer. Semua halaman dan service memakai ini,
 * jadi ganti mode cukup lewat env DATA_MODE.
 */
export interface Repo {
  mode: DataMode;
  list<T = Row>(table: TableName): Promise<T[]>;
  get<T = Row>(table: TableName, id: string): Promise<T | null>;
  insert<T = Row>(table: TableName, row: Record<string, unknown>): Promise<T>;
  update<T = Row>(
    table: TableName,
    id: string,
    patch: Record<string, unknown>,
  ): Promise<T>;
  remove(table: TableName, id: string): Promise<void>;

  /** stok pakai primary key gabungan (produk_id, cabang_id) */
  listStok(cabangId?: string): Promise<Stok[]>;
  upsertStok(row: Stok): Promise<void>;

  /** tabel pengaturan: key -> value jsonb */
  getSetting<T = unknown>(key: string): Promise<T | null>;
  setSetting(key: string, value: unknown): Promise<void>;
}

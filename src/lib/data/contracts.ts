import type { Row, Stok, TableName } from "@/lib/types";

export type DataMode = "local" | "supabase";

/**
 * Kontrak CRUD dasar. Semua adapter data (local JSON, Supabase) wajib
 * memenuhi bentuk ini supaya halaman tidak berubah saat mode diganti.
 */
export interface CrudStore {
  list<T = Row>(table: TableName): Promise<T[]>;
  get<T = Row>(table: TableName, id: string): Promise<T | null>;
  /** alias get, dipakai modul yang baru */
  getById<T = Row>(table: TableName, id: string): Promise<T | null>;
  create<T = Row>(table: TableName, data: Record<string, unknown>): Promise<T>;
  update<T = Row>(table: TableName, id: string, patch: Record<string, unknown>): Promise<T>;
  remove(table: TableName, id: string): Promise<void>;
  /** Kembalikan data lokal ke seed awal. Hanya berlaku di mode local. */
  resetSeed(): Promise<void>;
}

/** Input operasi atomik: satu aksi = beberapa tabel ikut berubah. */
export interface ItemJual {
  produk_id: string;
  qty: number;
  harga_jual: number;
  hpp: number;
}

export interface ItemBeli {
  produk_id: string;
  qty: number;
  harga_satuan: number;
}

export interface InputPenjualan {
  tanggal: string;
  cabang_id: string;
  kasir_id: string | null;
  pelanggan_id: string | null;
  items: ItemJual[];
  diskon: number;
  metode_bayar: "tunai" | "qris" | "transfer" | "kredit";
  bayar: number;
  poin_pakai?: number;
  catatan?: string | null;
}

export interface InputPembelian {
  tanggal: string;
  supplier_id: string | null;
  cabang_id: string;
  status_bayar: "lunas" | "hutang";
  jatuh_tempo?: string | null;
  catatan?: string | null;
  items: ItemBeli[];
}

export interface InputRetur {
  tanggal: string;
  pembelian_id: string | null;
  supplier_id: string | null;
  cabang_id: string;
  keterangan?: string | null;
  items: ItemBeli[];
}

export interface InputSaldoAwalStok {
  tanggal: string;
  cabang_id: string;
  items: { produk_id: string; qty: number; hpp: number; keterangan?: string | null }[];
}

export interface InputPenyesuaian {
  tanggal: string;
  cabang_id: string;
  keterangan?: string | null;
  items: { produk_id: string; qty_fisik: number }[];
}

export interface InputTransferStok {
  tanggal: string;
  dari_cabang_id: string;
  ke_cabang_id: string;
  keterangan?: string | null;
  items: { produk_id: string; qty: number }[];
}

/** Operasi atomik stok, penjualan, hutang, piutang. */
export interface OperasiData {
  buatPenjualan(input: InputPenjualan): Promise<{ id: string; nomor: string; total: number }>;
  terimaPembelian(input: InputPembelian): Promise<{ id: string; nomor: string; total: number }>;
  returPembelian(input: InputRetur): Promise<{ id: string; nomor: string; total: number }>;
  saldoAwalStok(input: InputSaldoAwalStok): Promise<{ jumlah: number }>;
  sesuaikanStok(input: InputPenyesuaian): Promise<{ id: string; jumlah: number }>;
  transferStok(input: InputTransferStok): Promise<{ jumlah: number }>;
  bayarHutang(input: { hutang_id: string; tanggal: string; jumlah: number; metode?: string | null; catatan?: string | null }): Promise<void>;
  bayarPiutang(input: { piutang_id: string; tanggal: string; jumlah: number; metode?: string | null; catatan?: string | null }): Promise<void>;
  saldoAwalHutang(input: { supplier_id: string; tanggal: string; jumlah: number; jatuh_tempo?: string | null; catatan?: string | null }): Promise<void>;
  saldoAwalPiutang(input: { pelanggan_id: string; tanggal: string; jumlah: number; jatuh_tempo?: string | null; catatan?: string | null }): Promise<void>;
}

/**
 * Kontrak lengkap data layer. Semua halaman dan service memakai ini,
 * jadi ganti mode cukup lewat env NEXT_PUBLIC_DATA_MODE / DATA_MODE.
 */
export interface Repo extends CrudStore, OperasiData {
  mode: DataMode;
  /** stok pakai primary key gabungan (produk_id, cabang_id) */
  listStok(cabangId?: string): Promise<Stok[]>;
  upsertStok(row: Stok): Promise<void>;
  /** tabel pengaturan: key -> value jsonb */
  getSetting<T = unknown>(key: string): Promise<T | null>;
  setSetting(key: string, value: unknown): Promise<void>;
}

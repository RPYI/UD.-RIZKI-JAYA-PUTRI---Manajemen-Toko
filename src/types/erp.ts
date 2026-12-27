// Tipe domain UD. RIZKI JAYA PUTRI.
// Nama field sengaja snake_case supaya sama persis dengan kolom Supabase,
// jadi tidak perlu lapisan mapping antara mode local dan supabase.

export type Role = "owner" | "keuangan" | "gudang" | "kasir" | "supervisor";

export interface Row {
  id: string;
}

export interface Profile extends Row {
  nama: string;
  email: string | null;
  role: Role;
  aktif: boolean;
  /** khusus mode local: password demo plain-text, tidak dipakai di supabase */
  password?: string;
  created_at?: string;
}

export interface Cabang extends Row {
  kode: string;
  nama: string;
  alamat: string | null;
  telepon: string | null;
  aktif: boolean;
}

export interface KategoriProduk extends Row {
  nama: string;
}

export interface KategoriBiaya extends Row {
  nama: string;
}

export interface Supplier extends Row {
  nama: string;
  kontak: string | null;
  telepon: string | null;
  alamat: string | null;
  catatan: string | null;
}

export interface Pelanggan extends Row {
  nama: string;
  telepon: string | null;
  alamat: string | null;
  catatan: string | null;
}

export interface Produk extends Row {
  kode: string;
  nama: string;
  kategori_id: string | null;
  satuan: string;
  hpp: number;
  harga_jual: number;
  stok_min: number;
  aktif: boolean;
}

export interface Stok {
  produk_id: string;
  cabang_id: string;
  qty: number;
}

export type TipeKartuStok =
  | "saldo_awal"
  | "pembelian"
  | "penjualan"
  | "retur_pembelian"
  | "penyesuaian"
  | "transfer_keluar"
  | "transfer_masuk";

export interface KartuStok extends Row {
  produk_id: string;
  cabang_id: string;
  tanggal: string;
  tipe: TipeKartuStok;
  qty: number;
  hpp: number | null;
  keterangan: string | null;
  ref_id: string | null;
}

export interface SaldoAwalStok extends Row {
  tanggal: string;
  produk_id: string;
  cabang_id: string;
  qty: number;
  hpp: number;
  keterangan: string | null;
}

export interface PenyesuaianStok extends Row {
  tanggal: string;
  cabang_id: string;
  keterangan: string | null;
}

export interface PenyesuaianStokItem extends Row {
  penyesuaian_id: string;
  produk_id: string;
  qty_sistem: number;
  qty_fisik: number;
  selisih: number;
}

export interface Pembelian extends Row {
  nomor: string;
  tanggal: string;
  supplier_id: string | null;
  cabang_id: string;
  total: number;
  status_bayar: "lunas" | "hutang";
  jatuh_tempo: string | null;
  catatan: string | null;
}

export interface PembelianItem extends Row {
  pembelian_id: string;
  produk_id: string;
  qty: number;
  harga_satuan: number;
  subtotal: number;
}

export interface ReturPembelian extends Row {
  nomor: string;
  tanggal: string;
  pembelian_id: string | null;
  supplier_id: string | null;
  cabang_id: string;
  total: number;
  keterangan: string | null;
}

export interface ReturPembelianItem extends Row {
  retur_id: string;
  produk_id: string;
  qty: number;
  harga_satuan: number;
  subtotal: number;
}

export interface Hutang extends Row {
  supplier_id: string;
  sumber: "saldo_awal" | "pembelian";
  ref_id: string | null;
  tanggal: string;
  jumlah: number;
  jatuh_tempo: string | null;
  catatan: string | null;
}

export interface PembayaranHutang extends Row {
  hutang_id: string;
  tanggal: string;
  jumlah: number;
  metode: string | null;
  catatan: string | null;
}

export interface Penjualan extends Row {
  nomor: string;
  tanggal: string;
  cabang_id: string;
  kasir_id: string | null;
  pelanggan_id: string | null;
  subtotal: number;
  diskon: number;
  total: number;
  metode_bayar: "tunai" | "qris" | "transfer" | "kredit";
  bayar: number;
  kembali: number;
  status: "lunas" | "piutang";
  catatan: string | null;
}

export interface PenjualanItem extends Row {
  penjualan_id: string;
  produk_id: string;
  qty: number;
  harga_jual: number;
  hpp: number;
  subtotal: number;
}

export interface PoinReward extends Row {
  pelanggan_id: string;
  penjualan_id: string | null;
  tanggal: string;
  tipe: "dapat" | "pakai";
  poin: number;
  keterangan: string | null;
}

export interface Piutang extends Row {
  pelanggan_id: string;
  sumber: "saldo_awal" | "penjualan";
  ref_id: string | null;
  tanggal: string;
  jumlah: number;
  jatuh_tempo: string | null;
  catatan: string | null;
}

export interface PembayaranPiutang extends Row {
  piutang_id: string;
  tanggal: string;
  jumlah: number;
  metode: string | null;
  catatan: string | null;
}

export interface BiayaOperasional extends Row {
  tanggal: string;
  kategori_biaya_id: string | null;
  cabang_id: string;
  jumlah: number;
  keterangan: string | null;
}

export interface Pengaturan {
  key: string;
  value: unknown;
}

export const TABLES = [
  "profiles",
  "cabang",
  "kategori_produk",
  "kategori_biaya",
  "supplier",
  "pelanggan",
  "produk",
  "stok",
  "kartu_stok",
  "saldo_awal_stok",
  "penyesuaian_stok",
  "penyesuaian_stok_item",
  "pembelian",
  "pembelian_item",
  "retur_pembelian",
  "retur_pembelian_item",
  "hutang",
  "pembayaran_hutang",
  "penjualan",
  "penjualan_item",
  "poin_reward",
  "piutang",
  "pembayaran_piutang",
  "biaya_operasional",
] as const;

export type TableName = (typeof TABLES)[number];

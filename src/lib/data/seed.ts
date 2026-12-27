import type { TableName } from "@/lib/types";

const now = new Date().toISOString();

export const DEMO_PASSWORD = "demo123";

/** Seed awal untuk mode local. ID sengaja mudah dibaca biar gampang di-debug. */
export const SEED: Record<TableName | "pengaturan", Record<string, unknown>[]> = {
  profiles: [
    { id: "u-owner", nama: "Owner UD. RIZKI JAYA PUTRI", email: "owner@rizkijayaputri.id", role: "owner", aktif: true, password: DEMO_PASSWORD, created_at: now },
    { id: "u-keuangan", nama: "Admin Keuangan", email: "keuangan@rizkijayaputri.id", role: "keuangan", aktif: true, password: DEMO_PASSWORD, created_at: now },
    { id: "u-gudang", nama: "Admin Gudang", email: "gudang@rizkijayaputri.id", role: "gudang", aktif: true, password: DEMO_PASSWORD, created_at: now },
    { id: "u-kasir", nama: "Kasir 1", email: "kasir@rizkijayaputri.id", role: "kasir", aktif: true, password: DEMO_PASSWORD, created_at: now },
    { id: "u-supervisor", nama: "Kasir 2 (Supervisor)", email: "supervisor@rizkijayaputri.id", role: "supervisor", aktif: true, password: DEMO_PASSWORD, created_at: now },
  ],
  cabang: [
    { id: "cbg-pusat", kode: "PST", nama: "UD. RIZKI JAYA PUTRI Pusat", alamat: "Jl. Raya Pusat No. 1", telepon: "0281-000001", aktif: true },
    { id: "cbg-timur", kode: "TMR", nama: "UD. RIZKI JAYA PUTRI Timur", alamat: "Jl. Raya Timur No. 2", telepon: "0281-000002", aktif: true },
  ],
  kategori_produk: [
    { id: "kp-sembako", nama: "Sembako" },
    { id: "kp-minuman", nama: "Minuman" },
    { id: "kp-ringan", nama: "Makanan Ringan" },
    { id: "kp-atk", nama: "Alat Tulis" },
  ],
  kategori_biaya: [
    { id: "kb-listrik", nama: "Listrik & Air" },
    { id: "kb-gaji", nama: "Gaji" },
    { id: "kb-sewa", nama: "Sewa" },
    { id: "kb-transport", nama: "Transport" },
    { id: "kb-lain", nama: "Lain-lain" },
  ],
  supplier: [
    { id: "sup-1", nama: "PT Sumber Sembako", kontak: "Pak Andi", telepon: "0812-1111-2222", alamat: "Semarang", catatan: null },
    { id: "sup-2", nama: "CV Minuman Segar", kontak: "Bu Sari", telepon: "0812-3333-4444", alamat: "Tegal", catatan: null },
  ],
  pelanggan: [
    { id: "plg-umum", nama: "Pelanggan Umum", telepon: null, alamat: null, catatan: null },
    { id: "plg-budi", nama: "Budi", telepon: "0813-0000-1111", alamat: null, catatan: null },
    { id: "plg-warung", nama: "Warung Bu Tini", telepon: "0813-0000-2222", alamat: "Desa Krajan", catatan: "Pelanggan grosir" },
  ],
  produk: [
    { id: "prd-beras", kode: "P001", nama: "Beras 5kg", kategori_id: "kp-sembako", satuan: "karung", hpp: 62000, harga_jual: 68000, stok_min: 5, aktif: true },
    { id: "prd-gula", kode: "P002", nama: "Gula Pasir 1kg", kategori_id: "kp-sembako", satuan: "pcs", hpp: 15000, harga_jual: 17000, stok_min: 10, aktif: true },
    { id: "prd-minyak", kode: "P003", nama: "Minyak Goreng 1L", kategori_id: "kp-sembako", satuan: "pcs", hpp: 16000, harga_jual: 18500, stok_min: 12, aktif: true },
    { id: "prd-teh", kode: "P004", nama: "Teh Botol 350ml", kategori_id: "kp-minuman", satuan: "pcs", hpp: 3500, harga_jual: 5000, stok_min: 24, aktif: true },
    { id: "prd-kopi", kode: "P005", nama: "Kopi Sachet", kategori_id: "kp-minuman", satuan: "pcs", hpp: 1200, harga_jual: 2000, stok_min: 50, aktif: true },
    { id: "prd-chiki", kode: "P006", nama: "Chiki 68g", kategori_id: "kp-ringan", satuan: "pcs", hpp: 8000, harga_jual: 10000, stok_min: 20, aktif: true },
  ],
  stok: [
    { produk_id: "prd-beras", cabang_id: "cbg-pusat", qty: 20 },
    { produk_id: "prd-gula", cabang_id: "cbg-pusat", qty: 35 },
    { produk_id: "prd-minyak", cabang_id: "cbg-pusat", qty: 8 },
    { produk_id: "prd-teh", cabang_id: "cbg-pusat", qty: 60 },
    { produk_id: "prd-kopi", cabang_id: "cbg-pusat", qty: 120 },
    { produk_id: "prd-chiki", cabang_id: "cbg-pusat", qty: 15 },
    { produk_id: "prd-beras", cabang_id: "cbg-timur", qty: 6 },
    { produk_id: "prd-gula", cabang_id: "cbg-timur", qty: 12 },
    { produk_id: "prd-teh", cabang_id: "cbg-timur", qty: 24 },
  ],
  kartu_stok: [],
  saldo_awal_stok: [],
  penyesuaian_stok: [],
  penyesuaian_stok_item: [],
  pembelian: [],
  pembelian_item: [],
  retur_pembelian: [],
  retur_pembelian_item: [],
  hutang: [],
  pembayaran_hutang: [],
  penjualan: [],
  penjualan_item: [],
  poin_reward: [],
  piutang: [],
  pembayaran_piutang: [],
  biaya_operasional: [],
  pengaturan: [
    { key: "toko", value: { nama: "UD. RIZKI JAYA PUTRI", alamat: "", telepon: "", footer_struk: "Terima kasih sudah berbelanja", mata_uang: "IDR" } },
    { key: "poin_reward", value: { aktif: true, rupiah_per_poin: 10000, poin_per_transaksi: 1 } },
  ],
};

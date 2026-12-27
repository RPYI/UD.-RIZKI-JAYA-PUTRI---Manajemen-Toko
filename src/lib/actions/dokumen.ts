"use server";

import { revalidatePath } from "next/cache";
import { repo } from "@/lib/data";
import { requireAccess } from "@/lib/auth";

export type JenisDokumen =
  | "pembelian"
  | "retur"
  | "saldo-awal-stok"
  | "penyesuaian"
  | "transfer"
  | "saldo-awal-hutang"
  | "saldo-awal-piutang"
  | "bayar-hutang"
  | "bayar-piutang"
  | "penjualan";

/** Halaman pemilik tiap jenis dokumen: dipakai untuk cek izin + revalidate. */
const HREF: Record<JenisDokumen, string> = {
  pembelian: "/admin/purchases",
  retur: "/admin/purchases/returns",
  "saldo-awal-stok": "/admin/transactions/stock-opening",
  penyesuaian: "/admin/transactions/stock-adjustments",
  transfer: "/admin/inventory",
  "saldo-awal-hutang": "/admin/payables/opening",
  "saldo-awal-piutang": "/admin/transactions/receivables-opening",
  "bayar-hutang": "/admin/payables",
  "bayar-piutang": "/admin/reports/receivables-aging",
  penjualan: "/admin/transactions/pos",
};

export interface ItemMasuk {
  produk_id: string;
  qty: number;
  harga_satuan?: number;
  harga_jual?: number;
  hpp?: number;
}

interface Payload {
  tanggal?: string;
  cabang_id?: string;
  dari_cabang_id?: string;
  ke_cabang_id?: string;
  supplier_id?: string | null;
  pelanggan_id?: string | null;
  kasir_id?: string | null;
  pembelian_id?: string | null;
  status_bayar?: "lunas" | "hutang";
  jatuh_tempo?: string | null;
  catatan?: string | null;
  keterangan?: string | null;
  hutang_id?: string;
  piutang_id?: string;
  metode?: string | null;
  jumlah?: number;
  diskon?: number;
  metode_bayar?: "tunai" | "qris" | "transfer" | "kredit";
  bayar?: number;
  poin_pakai?: number;
  items?: ItemMasuk[];
}

function wajibItems(items: ItemMasuk[] | undefined) {
  if (!items || items.length === 0) throw new Error("Tambahkan minimal satu item");
  for (const it of items) {
    if (!it.produk_id) throw new Error("Produk pada item wajib dipilih");
    if (!it.qty || it.qty <= 0) throw new Error("Qty item harus lebih dari 0");
  }
  return items;
}

/** Satu pintu simpan dokumen transaksi; cek izin ikut halaman pemiliknya. */
export async function simpanDokumen(jenis: JenisDokumen, data: Payload) {
  await requireAccess(HREF[jenis]);
  const r = repo();
  const tanggal = data.tanggal || new Date().toLocaleDateString("en-CA");

  switch (jenis) {
    case "penjualan": {
      const items = wajibItems(data.items).map((i) => ({
        produk_id: i.produk_id,
        qty: i.qty,
        harga_jual: i.harga_jual ?? 0,
        hpp: i.hpp ?? 0,
      }));
      if (!data.cabang_id) throw new Error("Cabang wajib dipilih");
      const hasil = await r.buatPenjualan({
        tanggal,
        cabang_id: data.cabang_id,
        kasir_id: data.kasir_id ?? null,
        pelanggan_id: data.pelanggan_id ?? null,
        items,
        diskon: data.diskon ?? 0,
        metode_bayar: data.metode_bayar ?? "tunai",
        bayar: data.bayar ?? 0,
        poin_pakai: data.poin_pakai ?? 0,
        catatan: data.catatan ?? null,
      });
      revalidatePath("/admin");
      revalidatePath(HREF.penjualan);
      return { ok: true as const, ...hasil };
    }
    case "pembelian": {
      const items = wajibItems(data.items).map((i) => ({
        produk_id: i.produk_id,
        qty: i.qty,
        harga_satuan: i.harga_satuan ?? 0,
      }));
      if (!data.cabang_id) throw new Error("Cabang wajib dipilih");
      const hasil = await r.terimaPembelian({
        tanggal,
        supplier_id: data.supplier_id ?? null,
        cabang_id: data.cabang_id,
        status_bayar: data.status_bayar ?? "lunas",
        jatuh_tempo: data.jatuh_tempo ?? null,
        catatan: data.catatan ?? null,
        items,
      });
      revalidatePath(HREF.pembelian);
      revalidatePath("/admin/inventory");
      return { ok: true as const, ...hasil };
    }
    case "retur": {
      const items = wajibItems(data.items).map((i) => ({
        produk_id: i.produk_id,
        qty: i.qty,
        harga_satuan: i.harga_satuan ?? 0,
      }));
      if (!data.cabang_id) throw new Error("Cabang wajib dipilih");
      const hasil = await r.returPembelian({
        tanggal,
        pembelian_id: data.pembelian_id ?? null,
        supplier_id: data.supplier_id ?? null,
        cabang_id: data.cabang_id,
        keterangan: data.keterangan ?? null,
        items,
      });
      revalidatePath(HREF.retur);
      revalidatePath("/admin/inventory");
      return { ok: true as const, ...hasil };
    }
    case "saldo-awal-stok": {
      const items = wajibItems(data.items).map((i) => ({
        produk_id: i.produk_id,
        qty: i.qty,
        hpp: i.harga_satuan ?? 0,
        keterangan: data.keterangan ?? null,
      }));
      if (!data.cabang_id) throw new Error("Cabang wajib dipilih");
      const hasil = await r.saldoAwalStok({ tanggal, cabang_id: data.cabang_id, items });
      revalidatePath(HREF["saldo-awal-stok"]);
      revalidatePath("/admin/inventory");
      return { ok: true as const, ...hasil };
    }
    case "penyesuaian": {
      const items = wajibItems(data.items).map((i) => ({
        produk_id: i.produk_id,
        qty_fisik: i.qty,
      }));
      if (!data.cabang_id) throw new Error("Cabang wajib dipilih");
      const hasil = await r.sesuaikanStok({
        tanggal,
        cabang_id: data.cabang_id,
        keterangan: data.keterangan ?? null,
        items,
      });
      revalidatePath(HREF.penyesuaian);
      revalidatePath("/admin/inventory");
      return { ok: true as const, ...hasil };
    }
    case "transfer": {
      const items = wajibItems(data.items).map((i) => ({ produk_id: i.produk_id, qty: i.qty }));
      if (!data.dari_cabang_id || !data.ke_cabang_id) throw new Error("Cabang asal dan tujuan wajib dipilih");
      const hasil = await r.transferStok({
        tanggal,
        dari_cabang_id: data.dari_cabang_id,
        ke_cabang_id: data.ke_cabang_id,
        keterangan: data.keterangan ?? null,
        items,
      });
      revalidatePath(HREF.transfer);
      return { ok: true as const, ...hasil };
    }
    case "saldo-awal-hutang": {
      if (!data.supplier_id) throw new Error("Supplier wajib dipilih");
      if (!data.jumlah || data.jumlah <= 0) throw new Error("Jumlah harus lebih dari 0");
      await r.saldoAwalHutang({
        supplier_id: data.supplier_id,
        tanggal,
        jumlah: data.jumlah,
        jatuh_tempo: data.jatuh_tempo ?? null,
        catatan: data.catatan ?? null,
      });
      revalidatePath(HREF["saldo-awal-hutang"]);
      return { ok: true as const, jumlah: 1 };
    }
    case "saldo-awal-piutang": {
      if (!data.pelanggan_id) throw new Error("Pelanggan wajib dipilih");
      if (!data.jumlah || data.jumlah <= 0) throw new Error("Jumlah harus lebih dari 0");
      await r.saldoAwalPiutang({
        pelanggan_id: data.pelanggan_id,
        tanggal,
        jumlah: data.jumlah,
        jatuh_tempo: data.jatuh_tempo ?? null,
        catatan: data.catatan ?? null,
      });
      revalidatePath(HREF["saldo-awal-piutang"]);
      return { ok: true as const, jumlah: 1 };
    }
    case "bayar-hutang": {
      if (!data.hutang_id) throw new Error("Hutang tidak dikenal");
      if (!data.jumlah || data.jumlah <= 0) throw new Error("Jumlah bayar harus lebih dari 0");
      await r.bayarHutang({
        hutang_id: data.hutang_id,
        tanggal,
        jumlah: data.jumlah,
        metode: data.metode ?? null,
        catatan: data.catatan ?? null,
      });
      revalidatePath(HREF["bayar-hutang"]);
      return { ok: true as const, jumlah: 1 };
    }
    case "bayar-piutang": {
      if (!data.piutang_id) throw new Error("Piutang tidak dikenal");
      if (!data.jumlah || data.jumlah <= 0) throw new Error("Jumlah bayar harus lebih dari 0");
      await r.bayarPiutang({
        piutang_id: data.piutang_id,
        tanggal,
        jumlah: data.jumlah,
        metode: data.metode ?? null,
        catatan: data.catatan ?? null,
      });
      revalidatePath(HREF["bayar-piutang"]);
      return { ok: true as const, jumlah: 1 };
    }
  }
}

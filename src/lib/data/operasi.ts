import { randomUUID } from "node:crypto";
import type { CrudStore, OperasiData } from "./contracts";
import { nomorDokumen } from "@/lib/format";
import type { Produk, Stok, TableName } from "@/lib/types";

/** Bagian kecil dari CrudStore yang dibutuhkan operasi atomik. */
type Crud = Pick<CrudStore, "list" | "create" | "update">;

const hariIni = () => new Date().toLocaleDateString("en-CA");

/**
 * Operasi atomik ditulis sekali di sini, lalu dipakai adapter local maupun
 * supabase. Jadi aturan stok/kartu stok/piutang tidak bisa berbeda antar mode.
 */
export function buatOperasi(c: Crud, upsertStok: (row: Stok) => Promise<void>): OperasiData {
  async function stokSekarang(produk_id: string, cabang_id: string) {
    const list = await c.list<Stok>("stok");
    return list.find((s) => s.produk_id === produk_id && s.cabang_id === cabang_id)?.qty ?? 0;
  }

  async function setStok(produk_id: string, cabang_id: string, qty: number) {
    await upsertStok({ produk_id, cabang_id, qty });
  }

  async function kartu(input: {
    produk_id: string;
    cabang_id: string;
    tanggal: string;
    tipe:
      | "saldo_awal"
      | "pembelian"
      | "penjualan"
      | "retur_pembelian"
      | "penyesuaian"
      | "transfer_keluar"
      | "transfer_masuk";
    qty: number;
    hpp?: number | null;
    keterangan?: string | null;
    ref_id?: string | null;
  }) {
    await c.create("kartu_stok", {
      id: randomUUID(),
      produk_id: input.produk_id,
      cabang_id: input.cabang_id,
      tanggal: input.tanggal,
      tipe: input.tipe,
      qty: input.qty,
      hpp: input.hpp ?? null,
      keterangan: input.keterangan ?? null,
      ref_id: input.ref_id ?? null,
    });
  }

  return {
    async buatPenjualan(input) {
      const subtotal = input.items.reduce((a, i) => a + i.qty * i.harga_jual, 0);
      const total = Math.max(subtotal - (input.diskon || 0), 0);
      const kredit = input.metode_bayar === "kredit";
      const bayar = kredit ? 0 : input.bayar;
      const kembali = kredit ? 0 : Math.max(bayar - total, 0);
      const semua = await c.list<{ nomor: string }>("penjualan");
      const tanggal = input.tanggal || hariIni();
      const nomor = nomorDokumen("INV", tanggal, semua.length + 1);
      const jual = await c.create<{ id: string }>("penjualan", {
        id: randomUUID(),
        nomor,
        tanggal,
        cabang_id: input.cabang_id,
        kasir_id: input.kasir_id,
        pelanggan_id: input.pelanggan_id,
        subtotal,
        diskon: input.diskon || 0,
        total,
        metode_bayar: input.metode_bayar,
        bayar,
        kembali,
        status: kredit ? "piutang" : "lunas",
        catatan: input.catatan ?? null,
      });

      for (const it of input.items) {
        await c.create("penjualan_item", {
          id: randomUUID(),
          penjualan_id: jual.id,
          produk_id: it.produk_id,
          qty: it.qty,
          harga_jual: it.harga_jual,
          hpp: it.hpp,
          subtotal: it.qty * it.harga_jual,
        });
        const sisa = (await stokSekarang(it.produk_id, input.cabang_id)) - it.qty;
        await setStok(it.produk_id, input.cabang_id, sisa);
        await kartu({
          produk_id: it.produk_id,
          cabang_id: input.cabang_id,
          tanggal,
          tipe: "penjualan",
          qty: -it.qty,
          hpp: it.hpp,
          keterangan: "Penjualan " + nomor,
          ref_id: jual.id,
        });
      }

      if (kredit && input.pelanggan_id) {
        await c.create("piutang", {
          id: randomUUID(),
          pelanggan_id: input.pelanggan_id,
          sumber: "penjualan",
          ref_id: jual.id,
          tanggal,
          jumlah: total,
          jatuh_tempo: null,
          catatan: "Penjualan " + nomor,
        });
      }

      if (input.pelanggan_id) {
        const poin = Math.floor(total / 10000);
        if (poin > 0) {
          await c.create("poin_reward", {
            id: randomUUID(),
            pelanggan_id: input.pelanggan_id,
            penjualan_id: jual.id,
            tanggal,
            tipe: "dapat",
            poin,
            keterangan: "Poin penjualan " + nomor,
          });
        }
        if (input.poin_pakai && input.poin_pakai > 0) {
          await c.create("poin_reward", {
            id: randomUUID(),
            pelanggan_id: input.pelanggan_id,
            penjualan_id: jual.id,
            tanggal,
            tipe: "pakai",
            poin: input.poin_pakai,
            keterangan: "Tukar poin " + nomor,
          });
        }
      }

      return { id: jual.id, nomor, total };
    },

    async terimaPembelian(input) {
      const tanggal = input.tanggal || hariIni();
      const total = input.items.reduce((a, i) => a + i.qty * i.harga_satuan, 0);
      const semua = await c.list<{ nomor: string }>("pembelian");
      const nomor = nomorDokumen("PO", tanggal, semua.length + 1);
      const beli = await c.create<{ id: string }>("pembelian", {
        id: randomUUID(),
        nomor,
        tanggal,
        supplier_id: input.supplier_id,
        cabang_id: input.cabang_id,
        total,
        status_bayar: input.status_bayar,
        jatuh_tempo: input.jatuh_tempo ?? null,
        catatan: input.catatan ?? null,
      });

      for (const it of input.items) {
        await c.create("pembelian_item", {
          id: randomUUID(),
          pembelian_id: beli.id,
          produk_id: it.produk_id,
          qty: it.qty,
          harga_satuan: it.harga_satuan,
          subtotal: it.qty * it.harga_satuan,
        });
        const sisa = (await stokSekarang(it.produk_id, input.cabang_id)) + it.qty;
        await setStok(it.produk_id, input.cabang_id, sisa);
        await kartu({
          produk_id: it.produk_id,
          cabang_id: input.cabang_id,
          tanggal,
          tipe: "pembelian",
          qty: it.qty,
          hpp: it.harga_satuan,
          keterangan: "Pembelian " + nomor,
          ref_id: beli.id,
        });
      }

      if (input.status_bayar === "hutang" && input.supplier_id) {
        await c.create("hutang", {
          id: randomUUID(),
          supplier_id: input.supplier_id,
          sumber: "pembelian",
          ref_id: beli.id,
          tanggal,
          jumlah: total,
          jatuh_tempo: input.jatuh_tempo ?? null,
          catatan: "Pembelian " + nomor,
        });
      }

      return { id: beli.id, nomor, total };
    },

    async returPembelian(input) {
      const tanggal = input.tanggal || hariIni();
      const total = input.items.reduce((a, i) => a + i.qty * i.harga_satuan, 0);
      const semua = await c.list<{ nomor: string }>("retur_pembelian");
      const nomor = nomorDokumen("RTB", tanggal, semua.length + 1);
      const retur = await c.create<{ id: string }>("retur_pembelian", {
        id: randomUUID(),
        nomor,
        tanggal,
        pembelian_id: input.pembelian_id,
        supplier_id: input.supplier_id,
        cabang_id: input.cabang_id,
        total,
        keterangan: input.keterangan ?? null,
      });

      for (const it of input.items) {
        await c.create("retur_pembelian_item", {
          id: randomUUID(),
          retur_id: retur.id,
          produk_id: it.produk_id,
          qty: it.qty,
          harga_satuan: it.harga_satuan,
          subtotal: it.qty * it.harga_satuan,
        });
        const sisa = (await stokSekarang(it.produk_id, input.cabang_id)) - it.qty;
        await setStok(it.produk_id, input.cabang_id, sisa);
        await kartu({
          produk_id: it.produk_id,
          cabang_id: input.cabang_id,
          tanggal,
          tipe: "retur_pembelian",
          qty: -it.qty,
          hpp: it.harga_satuan,
          keterangan: "Retur pembelian " + nomor,
          ref_id: retur.id,
        });
      }

      // kurangi hutang pembelian asal (kalau ada dan masih bersisa)
      if (input.pembelian_id) {
        const hutang = (await c.list<{ id: string; ref_id: string | null; jumlah: number }>("hutang")).find(
          (h) => h.ref_id === input.pembelian_id,
        );
        if (hutang) {
          const bayar = (await c.list<{ hutang_id: string; jumlah: number }>("pembayaran_hutang"))
            .filter((p) => p.hutang_id === hutang.id)
            .reduce((a, p) => a + p.jumlah, 0);
          const sisa = Math.max(hutang.jumlah - bayar - total, 0);
          await c.update("hutang", hutang.id, { jumlah: sisa + bayar });
        }
      }

      return { id: retur.id, nomor, total };
    },

    async saldoAwalStok(input) {
      const tanggal = input.tanggal || hariIni();
      for (const it of input.items) {
        await c.create("saldo_awal_stok", {
          id: randomUUID(),
          tanggal,
          produk_id: it.produk_id,
          cabang_id: input.cabang_id,
          qty: it.qty,
          hpp: it.hpp,
          keterangan: it.keterangan ?? null,
        });
        const sisa = (await stokSekarang(it.produk_id, input.cabang_id)) + it.qty;
        await setStok(it.produk_id, input.cabang_id, sisa);
        await kartu({
          produk_id: it.produk_id,
          cabang_id: input.cabang_id,
          tanggal,
          tipe: "saldo_awal",
          qty: it.qty,
          hpp: it.hpp,
          keterangan: it.keterangan ?? "Saldo awal stok",
        });
      }
      return { jumlah: input.items.length };
    },

    async sesuaikanStok(input) {
      const tanggal = input.tanggal || hariIni();
      const kepala = await c.create<{ id: string }>("penyesuaian_stok", {
        id: randomUUID(),
        tanggal,
        cabang_id: input.cabang_id,
        keterangan: input.keterangan ?? null,
      });
      const produk = await c.list<Produk>("produk");
      for (const it of input.items) {
        const sistem = await stokSekarang(it.produk_id, input.cabang_id);
        const selisih = it.qty_fisik - sistem;
        await c.create("penyesuaian_stok_item", {
          id: randomUUID(),
          penyesuaian_id: kepala.id,
          produk_id: it.produk_id,
          qty_sistem: sistem,
          qty_fisik: it.qty_fisik,
          selisih,
        });
        await setStok(it.produk_id, input.cabang_id, it.qty_fisik);
        await kartu({
          produk_id: it.produk_id,
          cabang_id: input.cabang_id,
          tanggal,
          tipe: "penyesuaian",
          qty: selisih,
          hpp: produk.find((p) => p.id === it.produk_id)?.hpp ?? null,
          keterangan: input.keterangan ?? "Penyesuaian stok",
          ref_id: kepala.id,
        });
      }
      return { id: kepala.id, jumlah: input.items.length };
    },

    async transferStok(input) {
      if (!input.dari_cabang_id || !input.ke_cabang_id) throw new Error("Cabang asal dan tujuan wajib dipilih");
      if (input.dari_cabang_id === input.ke_cabang_id) throw new Error("Cabang asal dan tujuan tidak boleh sama");
      const tanggal = input.tanggal || hariIni();
      const produk = await c.list<Produk>("produk");
      for (const it of input.items) {
        if (!it.qty || it.qty <= 0) throw new Error("Qty transfer harus lebih dari 0");
        const asal = await stokSekarang(it.produk_id, input.dari_cabang_id);
        if (asal < it.qty) throw new Error("Stok cabang asal tidak cukup untuk transfer");
      }
      for (const it of input.items) {
        const hpp = produk.find((p) => p.id === it.produk_id)?.hpp ?? null;
        const asal = await stokSekarang(it.produk_id, input.dari_cabang_id);
        const tujuan = await stokSekarang(it.produk_id, input.ke_cabang_id);
        await setStok(it.produk_id, input.dari_cabang_id, asal - it.qty);
        await setStok(it.produk_id, input.ke_cabang_id, tujuan + it.qty);
        await kartu({
          produk_id: it.produk_id,
          cabang_id: input.dari_cabang_id,
          tanggal,
          tipe: "transfer_keluar",
          qty: -it.qty,
          hpp,
          keterangan: input.keterangan ?? "Transfer stok keluar",
        });
        await kartu({
          produk_id: it.produk_id,
          cabang_id: input.ke_cabang_id,
          tanggal,
          tipe: "transfer_masuk",
          qty: it.qty,
          hpp,
          keterangan: input.keterangan ?? "Transfer stok masuk",
        });
      }
      return { jumlah: input.items.length };
    },

    async bayarHutang(input) {
      await c.create("pembayaran_hutang", {
        id: randomUUID(),
        hutang_id: input.hutang_id,
        tanggal: input.tanggal || hariIni(),
        jumlah: input.jumlah,
        metode: input.metode ?? null,
        catatan: input.catatan ?? null,
      });
    },

    async bayarPiutang(input) {
      await c.create("pembayaran_piutang", {
        id: randomUUID(),
        piutang_id: input.piutang_id,
        tanggal: input.tanggal || hariIni(),
        jumlah: input.jumlah,
        metode: input.metode ?? null,
        catatan: input.catatan ?? null,
      });
    },

    async saldoAwalHutang(input) {
      await c.create("hutang", {
        id: randomUUID(),
        supplier_id: input.supplier_id,
        sumber: "saldo_awal",
        ref_id: null,
        tanggal: input.tanggal || hariIni(),
        jumlah: input.jumlah,
        jatuh_tempo: input.jatuh_tempo ?? null,
        catatan: input.catatan ?? "Saldo awal hutang",
      });
    },

    async saldoAwalPiutang(input) {
      await c.create("piutang", {
        id: randomUUID(),
        pelanggan_id: input.pelanggan_id,
        sumber: "saldo_awal",
        ref_id: null,
        tanggal: input.tanggal || hariIni(),
        jumlah: input.jumlah,
        jatuh_tempo: input.jatuh_tempo ?? null,
        catatan: input.catatan ?? "Saldo awal piutang",
      });
    },
  };
}

export type { TableName };

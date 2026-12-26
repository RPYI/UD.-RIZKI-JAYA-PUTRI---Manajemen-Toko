import "server-only";

import { repo } from "@/lib/data";
import type {
  Hutang,
  PembayaranHutang,
  PembayaranPiutang,
  Penjualan,
  Piutang,
  Produk,
} from "@/lib/types";
import { rupiah } from "@/lib/utils";

/** Angka ringkas untuk dasbor. Semua dihitung dari tabel nyata. */
export async function ringkas() {
  const r = repo();
  const [produk, stok, penjualan, hutang, bayarHutang, piutang, bayarPiutang, pelanggan] =
    await Promise.all([
      r.list<Produk>("produk"),
      r.listStok(),
      r.list<Penjualan>("penjualan"),
      r.list<Hutang>("hutang"),
      r.list<PembayaranHutang>("pembayaran_hutang"),
      r.list<Piutang>("piutang"),
      r.list<PembayaranPiutang>("pembayaran_piutang"),
      r.list("pelanggan"),
    ]);

  const stokMap = new Map(stok.map((s) => [s.produk_id, s.qty]));
  const menipis = produk.filter(
    (p) => p.aktif && (stokMap.get(p.id) ?? 0) <= p.stok_min,
  ).length;

  const sisaHutang = jumlah(hutang.map((h) => h.jumlah)) - jumlah(bayarHutang.map((b) => b.jumlah));
  const sisaPiutang = jumlah(piutang.map((p) => p.jumlah)) - jumlah(bayarPiutang.map((b) => b.jumlah));

  const hariIni = new Date().toISOString().slice(0, 10);
  const bulanIni = hariIni.slice(0, 7);
  const omzetHari = jumlah(
    penjualan.filter((p) => p.tanggal.slice(0, 10) === hariIni).map((p) => p.total),
  );
  const omzetBulan = jumlah(
    penjualan.filter((p) => p.tanggal.startsWith(bulanIni)).map((p) => p.total),
  );

  // omzet 7 hari terakhir untuk grafik dasbor
  const HARI = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
  const grafik = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const tgl = d.toISOString().slice(0, 10);
    return {
      tgl,
      label: `${HARI[d.getDay()]} ${d.getDate()}`,
      total: jumlah(
        penjualan.filter((p) => p.tanggal.slice(0, 10) === tgl).map((p) => p.total),
      ),
    };
  });

  return {
    grafik,
    kartu: [
      { label: "Omzet Hari Ini", nilai: rupiah(omzetHari) },
      { label: "Omzet Bulan Ini", nilai: rupiah(omzetBulan) },
      { label: "Total Hutang Supplier", nilai: rupiah(sisaHutang) },
      { label: "Total Piutang Pelanggan", nilai: rupiah(sisaPiutang) },
      { label: "Produk aktif", nilai: String(produk.filter((p) => p.aktif).length) },
      { label: "Stok Menipis", nilai: String(menipis), catatan: "qty <= stok minimum" },
      { label: "Transaksi penjualan", nilai: String(penjualan.length) },
      { label: "Pelanggan terdaftar", nilai: String(pelanggan.length) },
    ],
  };
}

export function jumlah(xs: number[]) {
  return xs.reduce((a, b) => a + (Number(b) || 0), 0);
}

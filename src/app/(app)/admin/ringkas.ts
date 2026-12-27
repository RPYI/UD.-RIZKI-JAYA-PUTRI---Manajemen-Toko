import "server-only";

import { repo } from "@/lib/data";
import type {
  Cabang,
  Hutang,
  PembayaranHutang,
  PembayaranPiutang,
  Pembelian,
  Penjualan,
  PenjualanItem,
  Piutang,
  Produk,
  Profile,
  ReturPembelian,
} from "@/lib/types";

export function jumlah(xs: number[]) {
  return xs.reduce((a, b) => a + (Number(b) || 0), 0);
}

/** Semua angka dasbor dihitung dari tabel nyata (tanpa angka hardcode). */
export async function ringkas() {
  const r = repo();
  const [
    produk,
    stok,
    penjualan,
    penjualanItem,
    pembelian,
    hutang,
    bayarHutang,
    piutang,
    bayarPiutang,
    pelanggan,
    retur,
    opname,
    cabang,
    profiles,
    targetSetting,
    biaya,
    kategoriProduk,
    kategoriBiaya,
    supplier,
  ] = await Promise.all([
    r.list<Produk>("produk"),
    r.listStok(),
    r.list<Penjualan>("penjualan"),
    r.list<PenjualanItem>("penjualan_item"),
    r.list<Pembelian>("pembelian"),
    r.list<Hutang>("hutang"),
    r.list<PembayaranHutang>("pembayaran_hutang"),
    r.list<Piutang>("piutang"),
    r.list<PembayaranPiutang>("pembayaran_piutang"),
    r.list("pelanggan"),
    r.list<ReturPembelian>("retur_pembelian"),
    r.list("penyesuaian_stok_item"),
    r.list<Cabang>("cabang"),
    r.list<Profile>("profiles"),
    r.getSetting<number>("target_omzet"),
    r.list<{ id: string; tanggal: string; jumlah: number; cabang_id: string }>("biaya_operasional"),
    r.list("kategori_produk"),
    r.list("kategori_biaya"),
    r.list("supplier"),
  ]);

  const hariIni = new Date().toISOString().slice(0, 10);
  const bulanIni = hariIni.slice(0, 7);

  const trxHari = penjualan.filter((p) => p.tanggal.slice(0, 10) === hariIni);
  const trxBulan = penjualan.filter((p) => p.tanggal.startsWith(bulanIni));
  const omzetHari = jumlah(trxHari.map((p) => p.total));
  const omzetBulan = jumlah(trxBulan.map((p) => p.total));

  const idBulan = new Set(trxBulan.map((p) => p.id));
  const hppBulan = jumlah(
    penjualanItem.filter((i) => idBulan.has(i.penjualan_id)).map((i) => i.hpp * i.qty),
  );
  const marginPersen = omzetBulan > 0 ? Math.round(((omzetBulan - hppBulan) / omzetBulan) * 100) : 0;

  const target = Number(targetSetting) > 0 ? Number(targetSetting) : 10_000_000;
  const capaianPersen = Math.min(Math.round((omzetBulan / target) * 100), 100);

  const pembelianBulan = jumlah(
    pembelian.filter((p) => p.tanggal.startsWith(bulanIni)).map((p) => p.total),
  );

  const terbayarHutang = new Map<string, number>();
  for (const b of bayarHutang)
    terbayarHutang.set(b.hutang_id, (terbayarHutang.get(b.hutang_id) ?? 0) + b.jumlah);
  const sisaHutang = jumlah(
    hutang.map((h) => Math.max(h.jumlah - (terbayarHutang.get(h.id) ?? 0), 0)),
  );
  const batasTempo = Date.now() + 7 * 86400000;
  const daftarTempo = hutang
    .map((h) => ({ ...h, sisa: h.jumlah - (terbayarHutang.get(h.id) ?? 0) }))
    .filter((h) => h.sisa > 0 && h.jatuh_tempo && new Date(h.jatuh_tempo).getTime() <= batasTempo)
    .sort((a, b) => String(a.jatuh_tempo).localeCompare(String(b.jatuh_tempo)));
  const hutangTempo = daftarTempo.length;
  const namaSupplier = new Map(
    (supplier as { id: string; nama: string }[]).map((s) => [s.id, s.nama]),
  );

  const sisaPiutang =
    jumlah(piutang.map((p) => p.jumlah)) - jumlah(bayarPiutang.map((p) => p.jumlah));

  const qtyStok = new Map<string, number>();
  for (const s of stok) qtyStok.set(s.produk_id, (qtyStok.get(s.produk_id) ?? 0) + s.qty);
  const menipis = produk.filter((p) => p.aktif && (qtyStok.get(p.id) ?? 0) <= p.stok_min);

  const perCabang = cabang.map((c) => {
    const trx = trxHari.filter((p) => p.cabang_id === c.id);
    const bln = trxBulan.filter((p) => p.cabang_id === c.id);
    return {
      id: c.id,
      nama: c.nama,
      trxHari: trx.length,
      omzetHari: jumlah(trx.map((p) => p.total)),
      omzetBulan: jumlah(bln.map((p) => p.total)),
    };
  });

  const kasir = profiles.filter((p) => p.role === "kasir" || p.role === "supervisor");
  const perStaf = kasir.map((k) => {
    const trx = trxHari.filter((p) => p.kasir_id === k.id);
    return { id: k.id, nama: k.nama, trx: trx.length, omzet: jumlah(trx.map((p) => p.total)) };
  });

  const HARI = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
  const grafik = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const tgl = d.toISOString().slice(0, 10);
    return {
      tgl,
      label: HARI[d.getDay()] + " " + d.getDate(),
      total: jumlah(
        penjualan.filter((p) => p.tanggal.slice(0, 10) === tgl).map((p) => p.total),
      ),
    };
  });

  const returBulan = retur.filter((x) => x.tanggal.startsWith(bulanIni)).length;

  const biayaBulanIni = biaya.filter((x) => String(x.tanggal).startsWith(bulanIni));
  const totalBiayaBulan = jumlah(biayaBulanIni.map((x) => x.jumlah));

  return {
    kpi: {
      omzetHari,
      trxHari: trxHari.length,
      omzetBulan,
      pembelianBulan,
      sisaHutang,
      hutangTempo,
      sisaPiutang,
      stokMenipis: menipis.length,
      totalProduk: produk.filter((p) => p.aktif).length,
    },
    target: { target, capaianPersen, omzetBulan },
    margin: { persen: marginPersen, hpp: hppBulan },
    perCabang,
    perStaf,
    grafik,
    strip: {
      transaksi: trxHari.length,
      antreanRestock: menipis.length,
      returBulan,
      opname: opname.length,
      biayaBulan: totalBiayaBulan,
      alert: menipis.length + hutangTempo,
    },
    tabel: {
      menipis: menipis.slice(0, 8).map((p) => ({
        id: p.id,
        kode: p.kode,
        nama: p.nama,
        qty: qtyStok.get(p.id) ?? 0,
        min: p.stok_min,
      })),
      jatuhTempo: daftarTempo.slice(0, 8).map((h) => ({
        id: h.id,
        supplier: namaSupplier.get(h.supplier_id ?? "") ?? "-",
        sisa: h.sisa,
        jatuh_tempo: String(h.jatuh_tempo),
      })),
    },
    cepat: {
      produkAktif: produk.filter((p) => p.aktif).length,
      pelanggan: pelanggan.length,
      rataTransaksi: trxHari.length > 0 ? Math.round(omzetHari / trxHari.length) : 0,
      produkMenipis: menipis.slice(0, 5).map((p) => p.nama),
      biayaBulan: totalBiayaBulan,
      biayaJumlah: biayaBulanIni.length,
      master: {
        produk: produk.length,
        pelanggan: pelanggan.length,
        supplier: supplier.length,
        cabang: cabang.length,
        kategoriProduk: kategoriProduk.length,
        kategoriBiaya: kategoriBiaya.length,
      },
    },
  };
}

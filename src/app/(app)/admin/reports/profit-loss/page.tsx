import { PageHeader } from "@/components/page-header";
import { FilterBar } from "@/components/filter-bar";
import { LaporanTabel } from "@/components/laporan-tabel";
import { requireAccess } from "@/lib/auth";
import { repo } from "@/lib/data";
import { bacaFilter, cocok } from "@/lib/filter";
import { rupiah } from "@/lib/utils";
import type { BiayaOperasional, Cabang, KategoriBiaya, Penjualan, PenjualanItem } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function LabaRugiPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAccess("/admin/reports/profit-loss");
  const f = await bacaFilter(searchParams);
  const r = repo();
  const [jual, item, biaya, kategori, cabang] = await Promise.all([
    r.list<Penjualan>("penjualan"),
    r.list<PenjualanItem>("penjualan_item"),
    r.list<BiayaOperasional>("biaya_operasional"),
    r.list<KategoriBiaya>("kategori_biaya"),
    r.list<Cabang>("cabang"),
  ]);
  const namaCabang = new Map(cabang.map((c) => [c.id, c.nama]));
  const namaKategori = new Map(kategori.map((k) => [k.id, k.nama]));
  const petaJual = new Map(jual.map((x) => [x.id, x]));

  const laku = jual.filter((x) => cocok(x.tanggal, f, x.cabang_id));
  const idLaku = new Set(laku.map((x) => x.id));
  const itemLaku = item.filter((it) => idLaku.has(it.penjualan_id));
  const biayaLaku = biaya.filter((x) => cocok(x.tanggal, f, x.cabang_id));

  const omzet = laku.reduce((a, x) => a + (Number(x.total) || 0), 0);
  const hpp = itemLaku.reduce((a, it) => a + (Number(it.qty) || 0) * (Number(it.hpp) || 0), 0);
  const labaKotor = omzet - hpp;
  const totalBiaya = biayaLaku.reduce((a, x) => a + (Number(x.jumlah) || 0), 0);
  const labaBersih = labaKotor - totalBiaya;

  // rincian per bulan (YYYY-MM)
  const bulan = new Map<string, { omzet: number; hpp: number; biaya: number }>();
  const siap = (k: string) => {
    if (!bulan.has(k)) bulan.set(k, { omzet: 0, hpp: 0, biaya: 0 });
    return bulan.get(k)!;
  };
  for (const x of laku) siap(String(x.tanggal).slice(0, 7)).omzet += Number(x.total) || 0;
  for (const it of itemLaku) {
    const j = petaJual.get(it.penjualan_id);
    siap(String(j?.tanggal ?? "").slice(0, 7)).hpp += (Number(it.qty) || 0) * (Number(it.hpp) || 0);
  }
  for (const x of biayaLaku) siap(String(x.tanggal).slice(0, 7)).biaya += Number(x.jumlah) || 0;

  const rows = [...bulan.entries()]
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([bln, v]) => ({
      bulan: bln,
      omzet: v.omzet,
      hpp: v.hpp,
      laba_kotor: v.omzet - v.hpp,
      biaya: v.biaya,
      laba_bersih: v.omzet - v.hpp - v.biaya,
    }));

  const rowsBiaya = biayaLaku
    .slice()
    .sort((a, b) => String(b.tanggal).localeCompare(String(a.tanggal)))
    .map((x) => ({
      tanggal: x.tanggal,
      kategori: namaKategori.get(x.kategori_biaya_id ?? "") ?? "-",
      cabang: namaCabang.get(x.cabang_id) ?? "-",
      jumlah: x.jumlah,
      keterangan: x.keterangan,
    }));

  return (
    <div className="space-y-4">
      <PageHeader judul="Laporan Laba Rugi" deskripsi="Omzet, HPP, biaya operasional, dan laba bersih." />
      <FilterBar action="/admin/reports/profit-loss" cabang={cabang} nilai={f} />
      <LaporanTabel
        judul="Laba Rugi per Bulan"
        namaFile="laba-rugi"
        ringkasan={[
          { label: "Omzet", value: rupiah(omzet) },
          { label: "HPP", value: rupiah(hpp) },
          { label: "Laba kotor", value: rupiah(labaKotor) },
          { label: "Biaya operasional", value: rupiah(totalBiaya) },
          { label: "Laba bersih", value: rupiah(labaBersih) },
        ]}
        kolom={[
          { key: "bulan", label: "Bulan" },
          { key: "omzet", label: "Omzet", format: "rupiah" },
          { key: "hpp", label: "HPP", format: "rupiah" },
          { key: "laba_kotor", label: "Laba Kotor", format: "rupiah" },
          { key: "biaya", label: "Biaya Operasional", format: "rupiah" },
          { key: "laba_bersih", label: "Laba Bersih", format: "rupiah" },
        ]}
        baris={rows}
      />
      <LaporanTabel
        judul="Rincian Biaya Operasional"
        namaFile="biaya-operasional-rinci"
        kolom={[
          { key: "tanggal", label: "Tanggal", format: "tanggal" },
          { key: "kategori", label: "Kategori" },
          { key: "cabang", label: "Cabang" },
          { key: "jumlah", label: "Jumlah", format: "rupiah" },
          { key: "keterangan", label: "Keterangan" },
        ]}
        baris={rowsBiaya}
      />
    </div>
  );
}

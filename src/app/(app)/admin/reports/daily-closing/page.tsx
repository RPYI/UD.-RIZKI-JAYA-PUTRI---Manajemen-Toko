import { PageHeader } from "@/components/page-header";
import { FilterBar } from "@/components/filter-bar";
import { LaporanTabel } from "@/components/laporan-tabel";
import { requireAccess } from "@/lib/auth";
import { repo } from "@/lib/data";
import { bacaFilter, cocok } from "@/lib/filter";
import { rupiah } from "@/lib/utils";
import type { Cabang, Penjualan } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function TutupKasirPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAccess("/admin/reports/daily-closing");
  const f = await bacaFilter(searchParams);
  const r = repo();
  const [jual, cabang] = await Promise.all([r.list<Penjualan>("penjualan"), r.list<Cabang>("cabang")]);

  const rows = jual.filter((x) => cocok(x.tanggal, f, x.cabang_id));
  const perHari = new Map<string, { transaksi: number; omzet: number; tunai: number; qris: number; transfer: number; kredit: number }>();
  for (const x of rows) {
    const key = String(x.tanggal).slice(0, 10) + "|" + x.cabang_id;
    if (!perHari.has(key)) perHari.set(key, { transaksi: 0, omzet: 0, tunai: 0, qris: 0, transfer: 0, kredit: 0 });
    const v = perHari.get(key)!;
    v.transaksi += 1;
    v.omzet += Number(x.total) || 0;
    if (x.metode_bayar === "tunai") v.tunai += Number(x.total) || 0;
    else if (x.metode_bayar === "qris") v.qris += Number(x.total) || 0;
    else if (x.metode_bayar === "transfer") v.transfer += Number(x.total) || 0;
    else v.kredit += Number(x.total) || 0;
  }
  const namaCabang = new Map(cabang.map((c) => [c.id, c.nama]));

  const baris = [...perHari.entries()]
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([key, v]) => {
      const [tanggal, cabangId] = key.split("|");
      return { tanggal, cabang: namaCabang.get(cabangId) ?? "-", ...v };
    });

  const omzet = rows.reduce((a, x) => a + (Number(x.total) || 0), 0);

  return (
    <div className="space-y-4">
      <PageHeader judul="Rekap Harian / Tutup Kasir" deskripsi="Ringkasan penjualan per hari per cabang." />
      <FilterBar action="/admin/reports/daily-closing" cabang={cabang} nilai={f} />
      <LaporanTabel
        judul="Rekap Harian"
        namaFile="rekap-harian"
        ringkasan={[
          { label: "Omzet periode", value: rupiah(omzet) },
          { label: "Transaksi", value: String(rows.length) },
        ]}
        kolom={[
          { key: "tanggal", label: "Tanggal", format: "tanggal" },
          { key: "cabang", label: "Cabang" },
          { key: "transaksi", label: "Transaksi", format: "angka" },
          { key: "omzet", label: "Omzet", format: "rupiah" },
          { key: "tunai", label: "Tunai", format: "rupiah" },
          { key: "qris", label: "QRIS", format: "rupiah" },
          { key: "transfer", label: "Transfer", format: "rupiah" },
          { key: "kredit", label: "Tempo", format: "rupiah" },
        ]}
        baris={baris}
      />
    </div>
  );
}

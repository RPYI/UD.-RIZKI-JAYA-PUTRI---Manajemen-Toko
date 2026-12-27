import { PageHeader } from "@/components/page-header";
import { FilterBar } from "@/components/filter-bar";
import { LaporanTabel } from "@/components/laporan-tabel";
import { requireAccess } from "@/lib/auth";
import { repo } from "@/lib/data";
import { bacaFilter, cocok } from "@/lib/filter";
import type { Cabang, KartuStok, Produk } from "@/lib/types";

export const dynamic = "force-dynamic";

const TIPE: Record<string, string> = {
  saldo_awal: "Saldo awal",
  pembelian: "Pembelian",
  penjualan: "Penjualan",
  retur_pembelian: "Retur pembelian",
  penyesuaian: "Penyesuaian",
  transfer_keluar: "Transfer keluar",
  transfer_masuk: "Transfer masuk",
};

export default async function RiwayatStokPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAccess("/admin/reports/stock-history");
  const f = await bacaFilter(searchParams);
  const r = repo();
  const [kartu, produk, cabang] = await Promise.all([
    r.list<KartuStok>("kartu_stok"),
    r.list<Produk>("produk"),
    r.list<Cabang>("cabang"),
  ]);
  const petaProduk = new Map(produk.map((x) => [x.id, x]));
  const namaCabang = new Map(cabang.map((c) => [c.id, c.nama]));

  const rows = kartu
    .filter((k) => cocok(k.tanggal, f, k.cabang_id))
    .sort((a, b) => String(b.tanggal).localeCompare(String(a.tanggal)));

  return (
    <div className="space-y-4">
      <PageHeader judul="Riwayat Stok" deskripsi="Semua pergerakan stok dari kartu stok." />
      <FilterBar action="/admin/reports/stock-history" cabang={cabang} nilai={f} />
      <LaporanTabel
        judul="Riwayat Stok"
        namaFile="riwayat-stok"
        kolom={[
          { key: "tanggal", label: "Tanggal", format: "tanggal" },
          { key: "produk", label: "Produk" },
          { key: "cabang", label: "Cabang" },
          { key: "tipe", label: "Tipe" },
          { key: "qty", label: "Qty", format: "angka" },
          { key: "hpp", label: "HPP", format: "rupiah" },
          { key: "keterangan", label: "Keterangan" },
        ]}
        baris={rows.map((k) => ({
          tanggal: k.tanggal,
          produk: petaProduk.get(k.produk_id)?.nama ?? "-",
          cabang: namaCabang.get(k.cabang_id) ?? "-",
          tipe: TIPE[k.tipe] ?? k.tipe,
          qty: k.qty,
          hpp: k.hpp,
          keterangan: k.keterangan,
        }))}
      />
    </div>
  );
}

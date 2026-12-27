import { PageHeader } from "@/components/page-header";
import { FilterBar } from "@/components/filter-bar";
import { LaporanTabel } from "@/components/laporan-tabel";
import { requireAccess } from "@/lib/auth";
import { repo } from "@/lib/data";
import { bacaFilter } from "@/lib/filter";
import { rupiah } from "@/lib/utils";
import type { Cabang, Produk } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function PosisiStokPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAccess("/admin/reports/stock-position");
  const f = await bacaFilter(searchParams);
  const r = repo();
  const [stok, produk, cabang] = await Promise.all([
    r.listStok(),
    r.list<Produk>("produk"),
    r.list<Cabang>("cabang"),
  ]);
  const petaProduk = new Map(produk.map((x) => [x.id, x]));
  const namaCabang = new Map(cabang.map((c) => [c.id, c.nama]));

  const rows = stok.filter((s) => !f.cabang || s.cabang_id === f.cabang);
  const nilai = rows.reduce((a, s) => a + (Number(s.qty) || 0) * (Number(petaProduk.get(s.produk_id)?.hpp) || 0), 0);

  return (
    <div className="space-y-4">
      <PageHeader judul="Laporan Posisi Stok" deskripsi="Stok terkini per cabang." />
      <FilterBar action="/admin/reports/stock-position" cabang={cabang} nilai={f} />
      <LaporanTabel
        judul="Posisi Stok"
        namaFile="posisi-stok"
        ringkasan={[
          { label: "Nilai stok (HPP)", value: rupiah(nilai) },
          { label: "Baris", value: String(rows.length) },
        ]}
        kolom={[
          { key: "kode", label: "Kode" },
          { key: "produk", label: "Produk" },
          { key: "kategori", label: "Kategori" },
          { key: "cabang", label: "Cabang" },
          { key: "qty", label: "Qty", format: "angka" },
          { key: "satuan", label: "Satuan" },
          { key: "hpp", label: "HPP", format: "rupiah" },
          { key: "nilai", label: "Nilai", format: "rupiah" },
          { key: "status", label: "Status" },
        ]}
        baris={rows.map((s) => {
          const p = petaProduk.get(s.produk_id);
          const qty = Number(s.qty) || 0;
          const hpp = Number(p?.hpp) || 0;
          return {
            kode: p?.kode ?? "-",
            produk: p?.nama ?? "-",
            kategori: p?.kategori_id ? p.kategori_id : "-",
            cabang: namaCabang.get(s.cabang_id) ?? "-",
            qty,
            satuan: p?.satuan ?? "-",
            hpp,
            nilai: qty * hpp,
            status: p && qty <= Number(p.stok_min) ? "Menipis" : "Aman",
          };
        })}
      />
    </div>
  );
}

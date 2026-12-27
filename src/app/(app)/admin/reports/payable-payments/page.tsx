import { PageHeader } from "@/components/page-header";
import { FilterBar } from "@/components/filter-bar";
import { LaporanTabel } from "@/components/laporan-tabel";
import { requireAccess } from "@/lib/auth";
import { repo } from "@/lib/data";
import { bacaFilter, cocok } from "@/lib/filter";
import { rupiah } from "@/lib/utils";
import type { Cabang, Hutang, PembayaranHutang, Supplier } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function RiwayatBayarHutangPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAccess("/admin/reports/payable-payments");
  const f = await bacaFilter(searchParams);
  const r = repo();
  const [bayar, hutang, supplier, cabang] = await Promise.all([
    r.list<PembayaranHutang>("pembayaran_hutang"),
    r.list<Hutang>("hutang"),
    r.list<Supplier>("supplier"),
    r.list<Cabang>("cabang"),
  ]);
  const petaHutang = new Map(hutang.map((x) => [x.id, x]));
  const nama = new Map(supplier.map((x) => [x.id, x.nama]));

  const rows = bayar.filter((b) => cocok(b.tanggal, f));
  const total = rows.reduce((a, b) => a + (Number(b.jumlah) || 0), 0);

  return (
    <div className="space-y-4">
      <PageHeader judul="Riwayat Bayar Hutang" deskripsi="Semua pembayaran hutang ke supplier." />
      <FilterBar action="/admin/reports/payable-payments" cabang={cabang} nilai={f} pakaiCabang={false} />
      <LaporanTabel
        judul="Pembayaran Hutang"
        namaFile="pembayaran-hutang"
        ringkasan={[
          { label: "Total dibayar", value: rupiah(total) },
          { label: "Transaksi", value: String(rows.length) },
        ]}
        kolom={[
          { key: "tanggal", label: "Tanggal", format: "tanggal" },
          { key: "supplier", label: "Supplier" },
          { key: "jumlah", label: "Jumlah", format: "rupiah" },
          { key: "metode", label: "Metode" },
          { key: "catatan", label: "Catatan" },
        ]}
        baris={rows.map((b) => {
          const h = petaHutang.get(b.hutang_id);
          return {
            tanggal: b.tanggal,
            supplier: nama.get(h?.supplier_id ?? "") ?? "-",
            jumlah: b.jumlah,
            metode: b.metode ?? "-",
            catatan: b.catatan,
          };
        })}
      />
    </div>
  );
}

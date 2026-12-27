import { PageHeader } from "@/components/page-header";
import { FilterBar } from "@/components/filter-bar";
import { LaporanTabel } from "@/components/laporan-tabel";
import { requireAccess } from "@/lib/auth";
import { repo } from "@/lib/data";
import { bacaFilter, cocok } from "@/lib/filter";
import { rupiah } from "@/lib/utils";
import type { Cabang, Pelanggan, PembayaranPiutang, Piutang } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function RiwayatPembayaranPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAccess("/admin/reports/payments");
  const f = await bacaFilter(searchParams);
  const r = repo();
  const [bayar, piutang, pelanggan, cabang] = await Promise.all([
    r.list<PembayaranPiutang>("pembayaran_piutang"),
    r.list<Piutang>("piutang"),
    r.list<Pelanggan>("pelanggan"),
    r.list<Cabang>("cabang"),
  ]);
  const petaPiutang = new Map(piutang.map((x) => [x.id, x]));
  const nama = new Map(pelanggan.map((x) => [x.id, x.nama]));

  const rows = bayar.filter((b) => cocok(b.tanggal, f));
  const total = rows.reduce((a, b) => a + (Number(b.jumlah) || 0), 0);

  return (
    <div className="space-y-4">
      <PageHeader judul="Riwayat Pembayaran Piutang" deskripsi="Semua penerimaan pembayaran piutang pelanggan." />
      <FilterBar action="/admin/reports/payments" cabang={cabang} nilai={f} pakaiCabang={false} />
      <LaporanTabel
        judul="Pembayaran Piutang"
        namaFile="pembayaran-piutang"
        ringkasan={[
          { label: "Total diterima", value: rupiah(total) },
          { label: "Transaksi", value: String(rows.length) },
        ]}
        kolom={[
          { key: "tanggal", label: "Tanggal", format: "tanggal" },
          { key: "pelanggan", label: "Pelanggan" },
          { key: "jumlah", label: "Jumlah", format: "rupiah" },
          { key: "metode", label: "Metode" },
          { key: "catatan", label: "Catatan" },
        ]}
        baris={rows.map((b) => {
          const p = petaPiutang.get(b.piutang_id);
          return {
            tanggal: b.tanggal,
            pelanggan: nama.get(p?.pelanggan_id ?? "") ?? "-",
            jumlah: b.jumlah,
            metode: b.metode ?? "-",
            catatan: b.catatan,
          };
        })}
      />
    </div>
  );
}

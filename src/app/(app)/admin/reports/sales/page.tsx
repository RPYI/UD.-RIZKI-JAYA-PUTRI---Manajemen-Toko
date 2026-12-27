import { PageHeader } from "@/components/page-header";
import { FilterBar } from "@/components/filter-bar";
import { LaporanTabel } from "@/components/laporan-tabel";
import { requireAccess } from "@/lib/auth";
import { repo } from "@/lib/data";
import { bacaFilter, cocok } from "@/lib/filter";
import { rupiah } from "@/lib/utils";
import type { Cabang, Pelanggan, Penjualan, Profile } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function LaporanPenjualanPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAccess("/admin/reports/sales");
  const f = await bacaFilter(searchParams);
  const r = repo();
  const [jual, cabang, pelanggan, profiles] = await Promise.all([
    r.list<Penjualan>("penjualan"),
    r.list<Cabang>("cabang"),
    r.list<Pelanggan>("pelanggan"),
    r.list<Profile>("profiles"),
  ]);
  const namaCabang = new Map(cabang.map((c) => [c.id, c.nama]));
  const namaPelanggan = new Map(pelanggan.map((c) => [c.id, c.nama]));
  const namaKasir = new Map(profiles.map((c) => [c.id, c.nama]));

  const rows = jual.filter((x) => cocok(x.tanggal, f, x.cabang_id));
  const omzet = rows.reduce((a, x) => a + (Number(x.total) || 0), 0);
  const piutang = rows.filter((x) => x.status === "piutang").reduce((a, x) => a + (Number(x.total) || 0), 0);

  return (
    <div className="space-y-4">
      <PageHeader judul="Laporan Penjualan" deskripsi="Semua transaksi penjualan sesuai filter." />
      <FilterBar action="/admin/reports/sales" cabang={cabang} nilai={f} />
      <LaporanTabel
        judul="Laporan Penjualan"
        namaFile="laporan-penjualan"
        ringkasan={[
          { label: "Omzet", value: rupiah(omzet) },
          { label: "Transaksi", value: String(rows.length) },
          { label: "Piutang", value: rupiah(piutang) },
        ]}
        kolom={[
          { key: "nomor", label: "Nomor" },
          { key: "tanggal", label: "Tanggal", format: "tanggal" },
          { key: "cabang", label: "Cabang" },
          { key: "kasir", label: "Kasir" },
          { key: "pelanggan", label: "Pelanggan" },
          { key: "subtotal", label: "Subtotal", format: "rupiah" },
          { key: "diskon", label: "Diskon", format: "rupiah" },
          { key: "total", label: "Total", format: "rupiah" },
          { key: "metode", label: "Metode" },
          { key: "status", label: "Status" },
        ]}
        baris={rows.map((x) => ({
          nomor: x.nomor,
          tanggal: x.tanggal,
          cabang: namaCabang.get(x.cabang_id) ?? "-",
          kasir: namaKasir.get(x.kasir_id ?? "") ?? "-",
          pelanggan: namaPelanggan.get(x.pelanggan_id ?? "") ?? "Umum",
          subtotal: x.subtotal,
          diskon: x.diskon,
          total: x.total,
          metode: x.metode_bayar,
          status: x.status === "piutang" ? "Piutang" : "Lunas",
        }))}
      />
    </div>
  );
}

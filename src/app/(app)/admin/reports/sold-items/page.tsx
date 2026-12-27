import { PageHeader } from "@/components/page-header";
import { FilterBar } from "@/components/filter-bar";
import { LaporanTabel } from "@/components/laporan-tabel";
import { requireAccess } from "@/lib/auth";
import { repo } from "@/lib/data";
import { bacaFilter, cocok } from "@/lib/filter";
import { canViewCost } from "@/lib/permissions";
import { rupiah } from "@/lib/utils";
import type { Cabang, Penjualan, PenjualanItem, Produk } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function BarangTerjualPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const p = await requireAccess("/admin/reports/sold-items");
  const lihatHpp = canViewCost(p.role);
  const f = await bacaFilter(searchParams);
  const r = repo();
  const [jual, item, produk, cabang] = await Promise.all([
    r.list<Penjualan>("penjualan"),
    r.list<PenjualanItem>("penjualan_item"),
    r.list<Produk>("produk"),
    r.list<Cabang>("cabang"),
  ]);
  const petaJual = new Map(jual.map((x) => [x.id, x]));
  const petaProduk = new Map(produk.map((x) => [x.id, x]));
  const namaCabang = new Map(cabang.map((c) => [c.id, c.nama]));

  const rows = item
    .map((it) => ({ it, j: petaJual.get(it.penjualan_id) }))
    .filter(({ j }) => j && cocok(j.tanggal, f, j.cabang_id));

  const omzet = rows.reduce((a, { it }) => a + (Number(it.subtotal) || 0), 0);
  const hpp = rows.reduce((a, { it }) => a + (Number(it.qty) || 0) * (Number(it.hpp) || 0), 0);
  const qty = rows.reduce((a, { it }) => a + (Number(it.qty) || 0), 0);

  const kolom = [
    { key: "tanggal", label: "Tanggal", format: "tanggal" as const },
    { key: "nomor", label: "No. Nota" },
    { key: "cabang", label: "Cabang" },
    { key: "produk", label: "Produk" },
    { key: "qty", label: "Qty", format: "angka" as const },
    { key: "harga", label: "Harga Jual", format: "rupiah" as const },
    { key: "subtotal", label: "Subtotal", format: "rupiah" as const },
    ...(lihatHpp
      ? [
          { key: "hpp", label: "HPP", format: "rupiah" as const },
          { key: "laba", label: "Laba", format: "rupiah" as const },
        ]
      : []),
  ];

  return (
    <div className="space-y-4">
      <PageHeader judul="Rincian Barang Terjual" deskripsi="Item per nota penjualan." />
      <FilterBar action="/admin/reports/sold-items" cabang={cabang} nilai={f} />
      <LaporanTabel
        judul="Rincian Barang Terjual"
        namaFile="barang-terjual"
        ringkasan={[
          { label: "Qty terjual", value: String(qty) },
          { label: "Omzet item", value: rupiah(omzet) },
          ...(lihatHpp ? [{ label: "Laba kotor", value: rupiah(omzet - hpp) }] : []),
        ]}
        kolom={kolom}
        baris={rows.map(({ it, j }) => ({
          tanggal: j?.tanggal ?? "",
          nomor: j?.nomor ?? "-",
          cabang: namaCabang.get(j?.cabang_id ?? "") ?? "-",
          produk: petaProduk.get(it.produk_id)?.nama ?? "-",
          qty: it.qty,
          harga: it.harga_jual,
          subtotal: it.subtotal,
          ...(lihatHpp
            ? {
                hpp: (Number(it.qty) || 0) * (Number(it.hpp) || 0),
                laba: (Number(it.subtotal) || 0) - (Number(it.qty) || 0) * (Number(it.hpp) || 0),
              }
            : {}),
        }))}
      />
    </div>
  );
}

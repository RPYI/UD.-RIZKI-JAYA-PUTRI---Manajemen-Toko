import { PageHeader } from "@/components/page-header";
import { LaporanTabel } from "@/components/laporan-tabel";
import { FormDokumen } from "@/components/form-dokumen";
import { requireAccess } from "@/lib/auth";
import { repo } from "@/lib/data";
import { isReadOnly } from "@/lib/rbac";
import type { Cabang, Produk, SaldoAwalStok } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function SaldoAwalStokPage() {
  const p = await requireAccess("/admin/transactions/stock-opening");
  const ro = isReadOnly(p.role, "/admin/transactions/stock-opening");
  const r = repo();
  const [produk, cabang, rows] = await Promise.all([
    r.list<Produk>("produk"),
    r.list<Cabang>("cabang"),
    r.list<SaldoAwalStok>("saldo_awal_stok"),
  ]);
  const namaProduk = new Map(produk.map((x) => [x.id, x.nama]));
  const namaCabang = new Map(cabang.map((c) => [c.id, c.nama]));

  return (
    <div className="space-y-4">
      <PageHeader judul="Saldo Awal Stok" deskripsi="Stok pembuka per cabang; menambah stok dan kartu stok." />
      {!ro && (
        <FormDokumen
          jenis="saldo-awal-stok"
          produk={produk.map((x) => ({ id: x.id, kode: x.kode, nama: x.nama, hpp: x.hpp, harga_jual: x.harga_jual }))}
          cabang={cabang.map((c) => ({ value: c.id, label: c.nama }))}
        />
      )}
      <LaporanTabel
        judul="Saldo Awal Stok"
        namaFile="saldo-awal-stok"
        kolom={[
          { key: "tanggal", label: "Tanggal", format: "tanggal" },
          { key: "produk", label: "Produk" },
          { key: "cabang", label: "Cabang" },
          { key: "qty", label: "Qty", format: "angka" },
          { key: "hpp", label: "HPP", format: "rupiah" },
          { key: "keterangan", label: "Keterangan" },
        ]}
        baris={rows.map((x) => ({
          tanggal: x.tanggal,
          produk: namaProduk.get(x.produk_id) ?? "-",
          cabang: namaCabang.get(x.cabang_id) ?? "-",
          qty: x.qty,
          hpp: x.hpp,
          keterangan: x.keterangan,
        }))}
      />
    </div>
  );
}

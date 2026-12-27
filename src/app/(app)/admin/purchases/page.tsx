import { PageHeader } from "@/components/page-header";
import { LaporanTabel } from "@/components/laporan-tabel";
import { FormDokumen } from "@/components/form-dokumen";
import { requireAccess } from "@/lib/auth";
import { repo } from "@/lib/data";
import { isReadOnly } from "@/lib/rbac";
import type { Cabang, Pembelian, Produk, Supplier } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function PembelianPage() {
  const p = await requireAccess("/admin/purchases");
  const ro = isReadOnly(p.role, "/admin/purchases");
  const r = repo();
  const [produk, cabang, supplier, rows] = await Promise.all([
    r.list<Produk>("produk"),
    r.list<Cabang>("cabang"),
    r.list<Supplier>("supplier"),
    r.list<Pembelian>("pembelian"),
  ]);
  const namaSupplier = new Map(supplier.map((s) => [s.id, s.nama]));
  const namaCabang = new Map(cabang.map((c) => [c.id, c.nama]));

  return (
    <div className="space-y-4">
      <PageHeader judul="Pembelian / Restock" deskripsi="Tambah stok otomatis; status hutang membuat catatan hutang supplier." />
      {!ro && (
        <FormDokumen
          jenis="pembelian"
          produk={produk.map((x) => ({ id: x.id, kode: x.kode, nama: x.nama, hpp: x.hpp, harga_jual: x.harga_jual }))}
          cabang={cabang.map((c) => ({ value: c.id, label: c.nama }))}
          supplier={supplier.map((s) => ({ value: s.id, label: s.nama }))}
        />
      )}
      <LaporanTabel
        judul="Daftar Pembelian"
        namaFile="pembelian"
        kolom={[
          { key: "nomor", label: "Nomor" },
          { key: "tanggal", label: "Tanggal", format: "tanggal" },
          { key: "supplier", label: "Supplier" },
          { key: "cabang", label: "Cabang" },
          { key: "total", label: "Total", format: "rupiah" },
          { key: "status", label: "Status" },
          { key: "jatuh_tempo", label: "Jatuh Tempo", format: "tanggal" },
        ]}
        baris={rows.map((x) => ({
          nomor: x.nomor,
          tanggal: x.tanggal,
          supplier: namaSupplier.get(x.supplier_id ?? "") ?? "-",
          cabang: namaCabang.get(x.cabang_id) ?? "-",
          total: x.total,
          status: x.status_bayar === "hutang" ? "Hutang" : "Lunas",
          jatuh_tempo: x.jatuh_tempo,
        }))}
      />
    </div>
  );
}

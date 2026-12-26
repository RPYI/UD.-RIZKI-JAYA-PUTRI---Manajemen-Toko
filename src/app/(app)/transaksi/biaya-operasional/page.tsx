import { CrudManager } from "@/components/crud-manager";
import { PageHeader } from "@/components/page-header";
import { requireAccess, getCabangAktif, cabangList } from "@/lib/auth";
import { repo } from "@/lib/data";
import { isReadOnly } from "@/lib/rbac";
import type { KategoriBiaya } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function Page() {
  const p = await requireAccess("/transaksi/biaya-operasional");
  const ro = isReadOnly(p.role, "/transaksi/biaya-operasional");
  const r = repo();
  const [rows, kategori, cabang, aktif] = await Promise.all([
    r.list("biaya_operasional"),
    r.list<KategoriBiaya>("kategori_biaya"),
    cabangList(),
    getCabangAktif(),
  ]);
  const opsiKategori = kategori.map((k) => ({ value: k.id, label: k.nama }));
  const opsiCabang = cabang.map((c) => ({ value: c.id, label: c.nama }));
  const petaKategori = Object.fromEntries(opsiKategori.map((k) => [k.value, k.label]));
  const petaCabang = Object.fromEntries(opsiCabang.map((c) => [c.value, c.label]));

  return (
    <div className="space-y-4">
      <PageHeader
        judul="Biaya Operasional"
        deskripsi="Catat pengeluaran rutin toko per cabang."
      />
      <CrudManager
        table="biaya_operasional"
        rows={rows as unknown as Record<string, unknown>[]}
        readOnly={ro}
        labelMap={{ kategori_biaya_id: petaKategori, cabang_id: petaCabang }}
        defaults={{ tanggal: new Date().toLocaleDateString("en-CA"), cabang_id: aktif?.id ?? "" }}
        filter={[
          { key: "kategori_biaya_id", label: "Kategori", opsi: opsiKategori },
          { key: "cabang_id", label: "Cabang", opsi: opsiCabang },
          { key: "tanggal_dari", label: "Dari tanggal" },
          { key: "tanggal_sampai", label: "Sampai tanggal" },
        ]}
        kolom={[
          { key: "tanggal", label: "Tanggal" },
          { key: "kategori_biaya_id", label: "Kategori" },
          { key: "cabang_id", label: "Cabang" },
          { key: "jumlah", label: "Jumlah", format: "rupiah" },
          { key: "keterangan", label: "Keterangan" },
        ]}
        fields={[
          { key: "tanggal", label: "Tanggal", jenis: "date", wajib: true },
          { key: "kategori_biaya_id", label: "Kategori Biaya", jenis: "select", opsi: opsiKategori },
          { key: "cabang_id", label: "Cabang", jenis: "select", opsi: opsiCabang, wajib: true },
          { key: "jumlah", label: "Jumlah (Rp)", jenis: "number", wajib: true },
          { key: "keterangan", label: "Keterangan", jenis: "textarea" },
        ]}
      />
    </div>
  );
}

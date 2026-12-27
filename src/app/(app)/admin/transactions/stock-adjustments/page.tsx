import { PageHeader } from "@/components/page-header";
import { LaporanTabel } from "@/components/laporan-tabel";
import { FormDokumen } from "@/components/form-dokumen";
import { requireAccess } from "@/lib/auth";
import { repo } from "@/lib/data";
import { isReadOnly } from "@/lib/rbac";
import type { Cabang, PenyesuaianStok, PenyesuaianStokItem, Produk } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function PenyesuaianStokPage() {
  const p = await requireAccess("/admin/transactions/stock-adjustments");
  const ro = isReadOnly(p.role, "/admin/transactions/stock-adjustments");
  const r = repo();
  const [produk, cabang, kepala, item] = await Promise.all([
    r.list<Produk>("produk"),
    r.list<Cabang>("cabang"),
    r.list<PenyesuaianStok>("penyesuaian_stok"),
    r.list<PenyesuaianStokItem>("penyesuaian_stok_item"),
  ]);
  const namaProduk = new Map(produk.map((x) => [x.id, x.nama]));
  const namaCabang = new Map(cabang.map((c) => [c.id, c.nama]));
  const mapKepala = new Map(kepala.map((k) => [k.id, k]));

  return (
    <div className="space-y-4">
      <PageHeader judul="Penyesuaian Stok" deskripsi="Opname, barang rusak, atau selisih stok fisik." />
      {!ro && (
        <FormDokumen
          jenis="penyesuaian"
          produk={produk.map((x) => ({ id: x.id, kode: x.kode, nama: x.nama, hpp: x.hpp, harga_jual: x.harga_jual }))}
          cabang={cabang.map((c) => ({ value: c.id, label: c.nama }))}
        />
      )}
      <LaporanTabel
        judul="Penyesuaian Stok"
        namaFile="penyesuaian-stok"
        kolom={[
          { key: "tanggal", label: "Tanggal", format: "tanggal" },
          { key: "produk", label: "Produk" },
          { key: "cabang", label: "Cabang" },
          { key: "sistem", label: "Stok Sistem", format: "angka" },
          { key: "fisik", label: "Stok Fisik", format: "angka" },
          { key: "selisih", label: "Selisih", format: "angka" },
          { key: "keterangan", label: "Keterangan" },
        ]}
        baris={item.map((it) => {
          const k = mapKepala.get(it.penyesuaian_id);
          return {
            tanggal: k?.tanggal ?? "",
            produk: namaProduk.get(it.produk_id) ?? "-",
            cabang: namaCabang.get(k?.cabang_id ?? "") ?? "-",
            sistem: it.qty_sistem,
            fisik: it.qty_fisik,
            selisih: it.selisih,
            keterangan: k?.keterangan ?? null,
          };
        })}
      />
    </div>
  );
}

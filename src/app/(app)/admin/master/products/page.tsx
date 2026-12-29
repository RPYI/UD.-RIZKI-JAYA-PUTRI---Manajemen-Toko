import { CrudManager } from "@/components/crud-manager";
import { PageHeader } from "@/components/page-header";
import { requireAccess } from "@/lib/auth";
import { repo } from "@/lib/data";
import { isReadOnly } from "@/lib/rbac";
import { canViewCost } from "@/lib/permissions";
import type { KategoriProduk } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function Page() {
  const p = await requireAccess("/admin/master/products");
  const ro = isReadOnly(p.role, "/admin/master/products");
  const lihatHpp = canViewCost(p.role);
  const r = repo();
  const [rows, kategori] = await Promise.all([
    r.list("produk"),
    r.list<KategoriProduk>("kategori_produk"),
  ]);
  const opsiKategori = kategori.map((k) => ({ value: k.id, label: k.nama }));
  // HPP tidak boleh ikut terkirim ke klien untuk role tanpa hak lihat modal
  const baris = (rows as unknown as Record<string, unknown>[]).map((x) => {
    const o = { ...x };
    if (!lihatHpp) delete o.hpp;
    return o;
  });

  return (
    <div className="space-y-4">
      <PageHeader
        judul="Data Produk"
        deskripsi="Master barang, harga jual, dan stok minimum."
      />
      <CrudManager
        table="produk"
        rows={baris}
        readOnly={ro}
        catatan={ro ? "Role kamu hanya bisa melihat data produk." : undefined}
        filter={[
          { key: "kategori_id", label: "Kategori", opsi: opsiKategori },
          {
            key: "aktif",
            label: "Status",
            opsi: [
              { value: "Aktif", label: "Aktif" },
              { value: "Nonaktif", label: "Nonaktif" },
            ],
          },
        ]}
        kolom={[
          { key: "kode", label: "Kode" },
          { key: "nama", label: "Nama Produk", sub: "kode" },
          { key: "satuan", label: "Satuan" },
          ...(lihatHpp ? [{ key: "hpp", label: "HPP", format: "rupiah" as const }] : []),
          { key: "harga_jual", label: "Harga Jual", format: "rupiah" },
          { key: "stok_min", label: "Stok Min" },
          { key: "aktif", label: "Status", format: "badge" },
        ]}
        fields={[
          { key: "kode", label: "Kode Produk", jenis: "text", wajib: true },
          { key: "nama", label: "Nama Produk", jenis: "text", wajib: true },
          { key: "kategori_id", label: "Kategori", jenis: "select", opsi: opsiKategori },
          { key: "satuan", label: "Satuan", jenis: "text", wajib: true },
          ...(lihatHpp ? [{ key: "hpp", label: "HPP (modal)", jenis: "number" as const }] : []),
          { key: "harga_jual", label: "Harga Jual", jenis: "number", wajib: true },
          { key: "stok_min", label: "Stok Minimum", jenis: "number" },
          { key: "aktif", label: "Produk aktif", jenis: "checkbox" },
        ]}
      />
    </div>
  );
}

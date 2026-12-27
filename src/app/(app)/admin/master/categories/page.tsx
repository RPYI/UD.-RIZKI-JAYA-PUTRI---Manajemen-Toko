import { CrudManager } from "@/components/crud-manager";
import { PageHeader } from "@/components/page-header";
import { requireAccess } from "@/lib/auth";
import { repo } from "@/lib/data";
import { isReadOnly } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export default async function Page() {
  const p = await requireAccess("/admin/master/categories");
  const ro = isReadOnly(p.role, "/admin/master/categories");
  const rows = await repo().list("kategori_produk");

  return (
    <div className="space-y-4">
      <PageHeader judul="Kategori Produk" deskripsi="Kelompok produk untuk laporan dan filter." />
      <CrudManager
        table="kategori_produk"
        rows={rows as unknown as Record<string, unknown>[]}
        readOnly={ro}
        kolom={[{ key: "nama", label: "Nama Kategori" }]}
        fields={[{ key: "nama", label: "Nama Kategori", jenis: "text", wajib: true }]}
      />
    </div>
  );
}

import { CrudManager } from "@/components/crud-manager";
import { PageHeader } from "@/components/page-header";
import { requireAccess } from "@/lib/auth";
import { repo } from "@/lib/data";
import { isReadOnly } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export default async function Page() {
  const p = await requireAccess("/admin/master/suppliers");
  const ro = isReadOnly(p.role, "/admin/master/suppliers");
  const rows = await repo().list("supplier");

  return (
    <div className="space-y-4">
      <PageHeader judul="Data Supplier" deskripsi="Pemasok barang untuk pembelian dan restock." />
      <CrudManager
        table="supplier"
        rows={rows as unknown as Record<string, unknown>[]}
        readOnly={ro}
        kolom={[{ key: "nama", label: "Nama Supplier" }, { key: "kontak", label: "Kontak" }, { key: "telepon", label: "Telepon" }, { key: "alamat", label: "Alamat" }]}
        fields={[{ key: "nama", label: "Nama Supplier", jenis: "text", wajib: true }, { key: "kontak", label: "Kontak Person", jenis: "text" }, { key: "telepon", label: "Telepon", jenis: "text" }, { key: "alamat", label: "Alamat", jenis: "textarea" }, { key: "catatan", label: "Catatan", jenis: "textarea" }]}
      />
    </div>
  );
}

import { CrudManager } from "@/components/crud-manager";
import { PageHeader } from "@/components/page-header";
import { requireAccess } from "@/lib/auth";
import { repo } from "@/lib/data";
import { isReadOnly } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export default async function Page() {
  const p = await requireAccess("/admin/master/branches");
  const ro = isReadOnly(p.role, "/admin/master/branches");
  const rows = await repo().list("cabang");

  return (
    <div className="space-y-4">
      <PageHeader judul="Data Cabang" deskripsi="Toko atau gudang yang dikelola." />
      <CrudManager
        table="cabang"
        rows={rows as unknown as Record<string, unknown>[]}
        readOnly={ro}
        kolom={[{ key: "kode", label: "Kode" }, { key: "nama", label: "Nama Cabang" }, { key: "telepon", label: "Telepon" }, { key: "aktif", label: "Status", format: "badge" }]}
        fields={[{ key: "kode", label: "Kode", jenis: "text", wajib: true }, { key: "nama", label: "Nama Cabang", jenis: "text", wajib: true }, { key: "alamat", label: "Alamat", jenis: "textarea" }, { key: "telepon", label: "Telepon", jenis: "text" }, { key: "aktif", label: "Cabang aktif", jenis: "checkbox" }]}
      />
    </div>
  );
}

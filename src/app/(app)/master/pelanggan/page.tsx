import { CrudManager } from "@/components/crud-manager";
import { PageHeader } from "@/components/page-header";
import { requireAccess } from "@/lib/auth";
import { repo } from "@/lib/data";
import { isReadOnly } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export default async function Page() {
  const p = await requireAccess("/master/pelanggan");
  const ro = isReadOnly(p.role, "/master/pelanggan");
  const rows = await repo().list("pelanggan");

  return (
    <div className="space-y-4">
      <PageHeader judul="Data Pelanggan" deskripsi="Pelanggan tetap dan pelanggan umum kasir." />
      <CrudManager
        table="pelanggan"
        rows={rows as unknown as Record<string, unknown>[]}
        readOnly={ro}
        kolom={[{ key: "nama", label: "Nama Pelanggan" }, { key: "telepon", label: "Telepon" }, { key: "alamat", label: "Alamat" }, { key: "catatan", label: "Catatan" }]}
        fields={[{ key: "nama", label: "Nama Pelanggan", jenis: "text", wajib: true }, { key: "telepon", label: "Telepon", jenis: "text" }, { key: "alamat", label: "Alamat", jenis: "textarea" }, { key: "catatan", label: "Catatan", jenis: "textarea" }]}
      />
    </div>
  );
}

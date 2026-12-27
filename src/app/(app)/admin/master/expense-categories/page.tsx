import { CrudManager } from "@/components/crud-manager";
import { PageHeader } from "@/components/page-header";
import { requireAccess } from "@/lib/auth";
import { repo } from "@/lib/data";
import { isReadOnly } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export default async function Page() {
  const p = await requireAccess("/admin/master/expense-categories");
  const ro = isReadOnly(p.role, "/admin/master/expense-categories");
  const rows = await repo().list("kategori_biaya");

  return (
    <div className="space-y-4">
      <PageHeader judul="Kategori Biaya" deskripsi="Kelompok biaya operasional." />
      <CrudManager
        table="kategori_biaya"
        rows={rows as unknown as Record<string, unknown>[]}
        readOnly={ro}
        kolom={[{ key: "nama", label: "Nama Kategori" }]}
        fields={[{ key: "nama", label: "Nama Kategori", jenis: "text", wajib: true }]}
      />
    </div>
  );
}

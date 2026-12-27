import { PageHeader } from "@/components/page-header";
import { PengaturanForm } from "@/components/pengaturan-form";
import { BackupPanel } from "@/components/backup-panel";
import { requireAccess } from "@/lib/auth";
import { repo } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function PengaturanTokoPage() {
  await requireAccess("/admin/settings/store");
  const r = repo();
  const nilai = (await r.getSetting<Record<string, unknown>>("toko")) ?? {};
  const mode = r.mode;

  return (
    <div className="space-y-4">
      <PageHeader judul="Pengaturan Toko" deskripsi="Identitas toko untuk struk dan nota." />
      <PengaturanForm
        jenis="toko"
        nilai={nilai}
        fields={[
          { name: "nama_toko", label: "Nama toko" },
          { name: "alamat", label: "Alamat", type: "textarea" },
          { name: "telepon", label: "Telepon" },
          { name: "footer_struk", label: "Catatan kaki struk", type: "textarea" },
        ]}
      />
      {mode === "local" ? (
        <BackupPanel />
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-600 shadow-sm">
          Mode data aktif: supabase. Backup/reset hanya tersedia di mode local.
        </div>
      )}
    </div>
  );
}

import { PageHeader } from "@/components/page-header";
import { PengaturanForm } from "@/components/pengaturan-form";
import { requireAccess } from "@/lib/auth";
import { repo } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function PengaturanAppPage() {
  await requireAccess("/admin/settings/app");
  const nilai = (await repo().getSetting<Record<string, unknown>>("app")) ?? {};

  return (
    <div className="space-y-4">
      <PageHeader judul="Pengaturan Aplikasi" deskripsi="Identitas aplikasi, format nota, dan aturan poin." />
      <PengaturanForm
        jenis="app"
        nilai={nilai}
        fields={[
          { name: "nama_aplikasi", label: "Nama aplikasi" },
          { name: "prefix_nota", label: "Prefix nomor nota" },
          { name: "poin_per_1000", label: "Poin per Rp 1.000 belanja", type: "number", suffix: "poin" },
          { name: "pajak_persen", label: "Pajak default", type: "number", suffix: "%" },
        ]}
      />
    </div>
  );
}

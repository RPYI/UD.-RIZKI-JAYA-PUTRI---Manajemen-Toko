import { PageHeader } from "@/components/page-header";
import { BiayaForm } from "@/components/biaya-form";
import { requireAccess, getCabangAktif } from "@/lib/auth";
import { repo } from "@/lib/data";
import { canManageExpenses } from "@/lib/permissions";
import { redirect } from "next/navigation";
import type { Cabang, KategoriBiaya } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function BiayaBaruPage() {
  const p = await requireAccess("/admin/expenses");
  if (!canManageExpenses(p.role)) redirect("/403?dari=" + encodeURIComponent("/admin/expenses"));

  const r = repo();
  const [cabang, kategori, aktif] = await Promise.all([
    r.list<Cabang>("cabang"),
    r.list<KategoriBiaya>("kategori_biaya"),
    getCabangAktif(),
  ]);

  return (
    <div className="space-y-4">
      <PageHeader judul="Tambah Biaya Operasional" deskripsi="Catat pengeluaran baru toko." />
      <BiayaForm
        cabang={cabang.map((c) => ({ value: c.id, label: c.nama }))}
        kategori={kategori.map((k) => ({ value: k.id, label: k.nama }))}
        awal={{
          tanggal: new Date().toLocaleDateString("en-CA"),
          cabang_id: aktif?.id ?? cabang[0]?.id ?? "",
          kategori_biaya_id: kategori[0]?.id ?? "",
          jumlah: 0,
          keterangan: "",
        }}
      />
    </div>
  );
}

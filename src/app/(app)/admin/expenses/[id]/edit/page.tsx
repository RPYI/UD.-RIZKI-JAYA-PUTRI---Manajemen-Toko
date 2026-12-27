import { notFound, redirect } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { BiayaForm } from "@/components/biaya-form";
import { requireAccess } from "@/lib/auth";
import { repo } from "@/lib/data";
import { canManageExpenses } from "@/lib/permissions";
import type { Cabang, KategoriBiaya } from "@/lib/types";

export const dynamic = "force-dynamic";

interface Biaya {
  id: string;
  tanggal: string;
  cabang_id: string;
  kategori_biaya_id: string;
  jumlah: number;
  keterangan: string | null;
}

export default async function BiayaEditPage({ params }: { params: Promise<{ id: string }> }) {
  const p = await requireAccess("/admin/expenses");
  if (!canManageExpenses(p.role)) redirect("/403?dari=" + encodeURIComponent("/admin/expenses"));

  const { id } = await params;
  const r = repo();
  const [biaya, cabang, kategori] = await Promise.all([
    r.get<Biaya>("biaya_operasional", id),
    r.list<Cabang>("cabang"),
    r.list<KategoriBiaya>("kategori_biaya"),
  ]);
  if (!biaya) notFound();

  return (
    <div className="space-y-4">
      <PageHeader judul="Ubah Biaya Operasional" deskripsi="Perbarui data pengeluaran." />
      <BiayaForm
        id={biaya.id}
        cabang={cabang.map((c) => ({ value: c.id, label: c.nama }))}
        kategori={kategori.map((k) => ({ value: k.id, label: k.nama }))}
        awal={{
          tanggal: biaya.tanggal,
          cabang_id: biaya.cabang_id,
          kategori_biaya_id: biaya.kategori_biaya_id,
          jumlah: biaya.jumlah,
          keterangan: biaya.keterangan ?? "",
        }}
      />
    </div>
  );
}

import { PageHeader } from "@/components/page-header";
import { LaporanTabel } from "@/components/laporan-tabel";
import { FormSederhana } from "@/components/form-sederhana";
import { requireAccess } from "@/lib/auth";
import { repo } from "@/lib/data";
import { isReadOnly } from "@/lib/rbac";
import type { Hutang, Supplier } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function SaldoAwalHutangPage() {
  const p = await requireAccess("/admin/payables/opening");
  const ro = isReadOnly(p.role, "/admin/payables/opening");
  const r = repo();
  const [supplier, hutang] = await Promise.all([r.list<Supplier>("supplier"), r.list<Hutang>("hutang")]);
  const nama = new Map(supplier.map((x) => [x.id, x.nama]));

  return (
    <div className="space-y-4">
      <PageHeader judul="Input Saldo Awal Hutang" deskripsi="Hutang supplier yang sudah ada sebelum sistem dipakai." />
      {!ro && (
        <FormSederhana
          jenis="saldo-awal-hutang"
          labelPihak="Supplier"
          pihak={supplier.map((x) => ({ value: x.id, label: x.nama }))}
        />
      )}
      <LaporanTabel
        judul="Saldo Awal Hutang"
        namaFile="saldo-awal-hutang"
        kolom={[
          { key: "tanggal", label: "Tanggal", format: "tanggal" },
          { key: "supplier", label: "Supplier" },
          { key: "jumlah", label: "Jumlah", format: "rupiah" },
          { key: "jatuh_tempo", label: "Jatuh Tempo", format: "tanggal" },
          { key: "catatan", label: "Catatan" },
        ]}
        baris={hutang
          .filter((x) => x.sumber === "saldo_awal")
          .map((x) => ({
            tanggal: x.tanggal,
            supplier: nama.get(x.supplier_id) ?? "-",
            jumlah: x.jumlah,
            jatuh_tempo: x.jatuh_tempo,
            catatan: x.catatan,
          }))}
      />
    </div>
  );
}

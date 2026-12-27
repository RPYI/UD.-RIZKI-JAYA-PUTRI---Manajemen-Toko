import { PageHeader } from "@/components/page-header";
import { LaporanTabel } from "@/components/laporan-tabel";
import { FormSederhana } from "@/components/form-sederhana";
import { requireAccess } from "@/lib/auth";
import { repo } from "@/lib/data";
import { isReadOnly } from "@/lib/rbac";
import type { Pelanggan, Piutang } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function SaldoAwalPiutangPage() {
  const p = await requireAccess("/admin/transactions/receivables-opening");
  const ro = isReadOnly(p.role, "/admin/transactions/receivables-opening");
  const r = repo();
  const [pelanggan, piutang] = await Promise.all([
    r.list<Pelanggan>("pelanggan"),
    r.list<Piutang>("piutang"),
  ]);
  const nama = new Map(pelanggan.map((x) => [x.id, x.nama]));

  return (
    <div className="space-y-4">
      <PageHeader judul="Saldo Awal Piutang" deskripsi="Piutang pelanggan yang sudah ada sebelum sistem dipakai." />
      {!ro && (
        <FormSederhana
          jenis="saldo-awal-piutang"
          labelPihak="Pelanggan"
          pihak={pelanggan.map((x) => ({ value: x.id, label: x.nama }))}
        />
      )}
      <LaporanTabel
        judul="Saldo Awal Piutang"
        namaFile="saldo-awal-piutang"
        kolom={[
          { key: "tanggal", label: "Tanggal", format: "tanggal" },
          { key: "pelanggan", label: "Pelanggan" },
          { key: "jumlah", label: "Jumlah", format: "rupiah" },
          { key: "jatuh_tempo", label: "Jatuh Tempo", format: "tanggal" },
          { key: "catatan", label: "Catatan" },
        ]}
        baris={piutang
          .filter((x) => x.sumber === "saldo_awal")
          .map((x) => ({
            tanggal: x.tanggal,
            pelanggan: nama.get(x.pelanggan_id) ?? "-",
            jumlah: x.jumlah,
            jatuh_tempo: x.jatuh_tempo,
            catatan: x.catatan,
          }))}
      />
    </div>
  );
}

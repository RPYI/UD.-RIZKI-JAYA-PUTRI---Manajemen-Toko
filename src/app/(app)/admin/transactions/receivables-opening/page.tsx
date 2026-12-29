import { PageHeader } from "@/components/page-header";
import { SaldoAwalPiutang } from "@/components/saldo-awal-piutang";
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
      <SaldoAwalPiutang
        readOnly={ro}
        pihak={pelanggan.map((x) => ({ value: x.id, label: x.nama }))}
        baris={piutang
          .filter((x) => x.sumber === "saldo_awal")
          .map((x) => ({
            tanggal: x.tanggal,
            pelanggan_id: x.pelanggan_id,
            pelanggan: nama.get(x.pelanggan_id) ?? "-",
            jumlah: x.jumlah,
            jatuh_tempo: x.jatuh_tempo,
            catatan: x.catatan,
          }))}
      />
    </div>
  );
}

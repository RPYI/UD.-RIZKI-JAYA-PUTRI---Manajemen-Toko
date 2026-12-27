import { CrudManager } from "@/components/crud-manager";
import { PageHeader } from "@/components/page-header";
import { requireAccess } from "@/lib/auth";
import { repo } from "@/lib/data";
import { isReadOnly } from "@/lib/rbac";
import type { Pelanggan, Piutang, PembayaranPiutang, PoinReward } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function Page() {
  const p = await requireAccess("/admin/master/customers");
  const ro = isReadOnly(p.role, "/admin/master/customers");
  const r = repo();
  const [pelanggan, piutang, bayar, poin] = await Promise.all([
    r.list<Pelanggan>("pelanggan"),
    r.list<Piutang>("piutang"),
    r.list<PembayaranPiutang>("pembayaran_piutang"),
    r.list<PoinReward>("poin_reward"),
  ]);

  // sisa piutang per pelanggan = jumlah piutang - pembayaran
  const terbayar = new Map<string, number>();
  for (const b of bayar) terbayar.set(b.piutang_id, (terbayar.get(b.piutang_id) ?? 0) + (Number(b.jumlah) || 0));
  const sisa = new Map<string, number>();
  for (const x of piutang) {
    const s = Math.max((Number(x.jumlah) || 0) - (terbayar.get(x.id) ?? 0), 0);
    sisa.set(x.pelanggan_id, (sisa.get(x.pelanggan_id) ?? 0) + s);
  }
  const saldoPoin = new Map<string, number>();
  for (const x of poin) {
    saldoPoin.set(x.pelanggan_id, (saldoPoin.get(x.pelanggan_id) ?? 0) + (x.tipe === "dapat" ? x.poin : -x.poin));
  }

  const rows = pelanggan.map((x) => ({
    ...x,
    poin_reward: saldoPoin.get(x.id) ?? 0,
    sisa_piutang: sisa.get(x.id) ?? 0,
  }));

  return (
    <div className="space-y-4">
      <PageHeader judul="Data Pelanggan" deskripsi="Kontak, poin reward, dan sisa piutang pelanggan." />
      <CrudManager
        table="pelanggan"
        rows={rows as unknown as Record<string, unknown>[]}
        readOnly={ro}
        kolom={[
          { key: "nama", label: "Nama Pelanggan" },
          { key: "telepon", label: "Telepon" },
          { key: "alamat", label: "Alamat" },
          { key: "poin_reward", label: "Poin Reward" },
          { key: "sisa_piutang", label: "Sisa Piutang", format: "rupiah" },
        ]}
        fields={[
          { key: "nama", label: "Nama Pelanggan", jenis: "text", wajib: true },
          { key: "telepon", label: "Telepon", jenis: "text" },
          { key: "alamat", label: "Alamat", jenis: "textarea" },
          { key: "catatan", label: "Catatan", jenis: "textarea" },
        ]}
      />
    </div>
  );
}

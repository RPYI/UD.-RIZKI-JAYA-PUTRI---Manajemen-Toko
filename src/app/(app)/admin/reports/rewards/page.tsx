import { PageHeader } from "@/components/page-header";
import { FilterBar } from "@/components/filter-bar";
import { LaporanTabel } from "@/components/laporan-tabel";
import { requireAccess } from "@/lib/auth";
import { repo } from "@/lib/data";
import { bacaFilter, cocok } from "@/lib/filter";
import type { Cabang, Pelanggan, PoinReward } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function LaporanRewardPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAccess("/admin/reports/rewards");
  const f = await bacaFilter(searchParams);
  const r = repo();
  const [reward, pelanggan, cabang] = await Promise.all([
    r.list<PoinReward>("poin_reward"),
    r.list<Pelanggan>("pelanggan"),
    r.list<Cabang>("cabang"),
  ]);
  const nama = new Map(pelanggan.map((x) => [x.id, x.nama]));

  const rows = reward.filter((x) => cocok(x.tanggal, f));
  const saldo = new Map<string, number>();
  for (const x of reward) saldo.set(x.pelanggan_id, (saldo.get(x.pelanggan_id) ?? 0) + (x.tipe === "dapat" ? x.poin : -x.poin));

  return (
    <div className="space-y-4">
      <PageHeader judul="Laporan Poin Reward" deskripsi="Poin yang didapat dan dipakai pelanggan." />
      <FilterBar action="/admin/reports/rewards" cabang={cabang} nilai={f} pakaiCabang={false} />
      <LaporanTabel
        judul="Poin Reward"
        namaFile="poin-reward"
        ringkasan={[
          { label: "Baris", value: String(rows.length) },
          { label: "Total poin aktif", value: String([...saldo.values()].reduce((a, b) => a + b, 0)) },
        ]}
        kolom={[
          { key: "tanggal", label: "Tanggal", format: "tanggal" },
          { key: "pelanggan", label: "Pelanggan" },
          { key: "tipe", label: "Tipe" },
          { key: "poin", label: "Poin", format: "angka" },
          { key: "keterangan", label: "Keterangan" },
        ]}
        baris={rows.map((x) => ({
          tanggal: x.tanggal,
          pelanggan: nama.get(x.pelanggan_id) ?? "-",
          tipe: x.tipe === "dapat" ? "Dapat" : "Pakai",
          poin: x.poin,
          keterangan: x.keterangan,
        }))}
      />
    </div>
  );
}

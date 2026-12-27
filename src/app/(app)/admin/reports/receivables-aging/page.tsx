import { PageHeader } from "@/components/page-header";
import { LaporanTabel } from "@/components/laporan-tabel";
import { TombolBayar } from "@/components/tombol-bayar";
import { requireAccess } from "@/lib/auth";
import { repo } from "@/lib/data";
import { isReadOnly } from "@/lib/rbac";
import { rupiah } from "@/lib/utils";
import type { Pelanggan, PembayaranPiutang, Piutang } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function UmurPiutangPage() {
  const p = await requireAccess("/admin/reports/receivables-aging");
  const ro = isReadOnly(p.role, "/admin/reports/receivables-aging");
  const r = repo();
  const [piutang, bayar, pelanggan] = await Promise.all([
    r.list<Piutang>("piutang"),
    r.list<PembayaranPiutang>("pembayaran_piutang"),
    r.list<Pelanggan>("pelanggan"),
  ]);
  const nama = new Map(pelanggan.map((x) => [x.id, x.nama]));
  const terbayar = new Map<string, number>();
  for (const b of bayar) terbayar.set(b.piutang_id, (terbayar.get(b.piutang_id) ?? 0) + (Number(b.jumlah) || 0));

  const hariIni = new Date();
  const rows = piutang
    .map((x) => {
      const sisa = Math.max((Number(x.jumlah) || 0) - (terbayar.get(x.id) ?? 0), 0);
      const umur = Math.max(
        Math.floor((hariIni.getTime() - new Date(x.tanggal).getTime()) / (1000 * 60 * 60 * 24)),
        0,
      );
      const kelompok = umur <= 30 ? "0-30 hari" : umur <= 60 ? "31-60 hari" : umur <= 90 ? "61-90 hari" : "> 90 hari";
      return {
        id: x.id,
        pelanggan: nama.get(x.pelanggan_id) ?? "-",
        sumber: x.sumber === "saldo_awal" ? "Saldo awal" : "Penjualan",
        tanggal: x.tanggal,
        jumlah: x.jumlah,
        dibayar: terbayar.get(x.id) ?? 0,
        sisa,
        umur,
        kelompok,
        jatuh_tempo: x.jatuh_tempo,
      };
    })
    .filter((x) => x.sisa > 0);

  const total = rows.reduce((a, x) => a + x.sisa, 0);

  return (
    <div className="space-y-4">
      <PageHeader judul="Analisa Umur Piutang" deskripsi="Piutang belum lunas dikelompokkan umur tagihan." />
      <LaporanTabel
        judul="Umur Piutang"
        namaFile="umur-piutang"
        ringkasan={[
          { label: "Total piutang", value: rupiah(total) },
          { label: "Jumlah tagihan", value: String(rows.length) },
        ]}
        kolom={[
          { key: "pelanggan", label: "Pelanggan" },
          { key: "sumber", label: "Sumber" },
          { key: "tanggal", label: "Tanggal", format: "tanggal" },
          { key: "jumlah", label: "Jumlah", format: "rupiah" },
          { key: "dibayar", label: "Dibayar", format: "rupiah" },
          { key: "sisa", label: "Sisa", format: "rupiah" },
          { key: "umur", label: "Umur (hari)", format: "angka" },
          { key: "kelompok", label: "Kelompok" },
        ]}
        baris={rows}
      />

      {!ro && rows.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="mb-3 text-sm font-semibold text-slate-800">Catat pembayaran piutang</h2>
          <div className="space-y-2">
            {rows.map((x) => (
              <div key={x.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 px-3 py-2">
                <span className="text-xs text-slate-600">
                  <span className="font-medium text-slate-800">{x.pelanggan}</span> · sisa {rupiah(x.sisa)} · {x.kelompok}
                </span>
                <TombolBayar jenis="bayar-piutang" id={x.id} sisa={x.sisa} label={"piutang " + x.pelanggan} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

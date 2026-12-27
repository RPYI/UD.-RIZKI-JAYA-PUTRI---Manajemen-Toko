import {
  AlertTriangle,
  ArrowDownUp,
  Boxes,
  ClipboardList,
  PackageX,
  ReceiptText,
  RotateCcw,
  ShoppingCart,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { requireAccess } from "@/lib/auth";
import { canViewCost } from "@/lib/rbac";
import { rupiah, tanggal as tglId } from "@/lib/utils";
import { ringkas } from "./ringkas";

export const dynamic = "force-dynamic";

function Ring({
  persen,
  label,
  detail,
  warna,
}: {
  persen: number;
  label: string;
  detail: string;
  warna: string;
}) {
  const r = 34;
  const keliling = 2 * Math.PI * r;
  const isi = Math.max(0, Math.min(persen, 100));
  return (
    <div className="flex items-center gap-4">
      <svg viewBox="0 0 84 84" className="size-20 shrink-0 -rotate-90">
        <circle cx="42" cy="42" r={r} fill="none" stroke="var(--color-line)" strokeWidth="9" />
        <circle
          cx="42"
          cy="42"
          r={r}
          fill="none"
          stroke={warna}
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={keliling}
          strokeDashoffset={keliling - (keliling * isi) / 100}
        />
      </svg>
      <div className="min-w-0">
        <p className="text-xs text-slate-500">{label}</p>
        <p className="angka text-2xl font-semibold tabular-nums text-slate-900">{persen}%</p>
        <p className="truncate text-[11px] text-slate-500">{detail}</p>
      </div>
    </div>
  );
}

export default async function AdminPage() {
  const p = await requireAccess("/admin");
  const lihatModal = canViewCost(p.role);
  const d = await ringkas();
  const maxGrafik = Math.max(...d.grafik.map((g) => g.total), 0);

  // KPI dipilih per role: kasir & supervisor tidak dapat metrik hutang/piutang/margin.
  const kpiSemua = [
    {
      label: "Omzet Hari Ini",
      nilai: rupiah(d.kpi.omzetHari),
      sub: d.kpi.trxHari + " transaksi hari ini",
      ikon: TrendingUp,
      kartu: "bg-linear-to-br from-brand to-brand-ink text-white",
      redup: "text-blue-100",
    },
    {
      label: "Total Pembelian / Restock",
      nilai: rupiah(d.kpi.pembelianBulan),
      sub: "bulan ini",
      ikon: ShoppingCart,
      kartu: "bg-linear-to-br from-slate-600 to-slate-800 text-white",
      redup: "text-slate-200",
    },
    {
      label: "Hutang Supplier",
      nilai: rupiah(d.kpi.sisaHutang),
      sub: d.kpi.hutangTempo + " jatuh tempo <= 7 hari",
      ikon: Wallet,
      kartu: "bg-linear-to-br from-accent-strong to-accent-deeper text-white",
      redup: "text-red-100",
    },
    {
      label: "Piutang Pelanggan",
      nilai: rupiah(d.kpi.sisaPiutang),
      sub: "sisa belum tertagih",
      ikon: ArrowDownUp,
      kartu: "bg-linear-to-br from-slate-500 to-slate-700 text-white",
      redup: "text-slate-200",
    },
    {
      label: "Stok Menipis",
      nilai: String(d.kpi.stokMenipis),
      sub: "dari " + d.kpi.totalProduk + " produk aktif",
      ikon: PackageX,
      kartu: "bg-linear-to-br from-accent-deeper to-brand-ink text-white",
      redup: "text-red-100",
    },
  ];
  const kpiRingkas = [
    kpiSemua[0],
    {
      label: "Transaksi Hari Ini",
      nilai: String(d.kpi.trxHari),
      sub: "nota tercatat hari ini",
      ikon: ReceiptText,
      kartu: "bg-linear-to-br from-slate-600 to-slate-800 text-white",
      redup: "text-slate-200",
    },
    {
      label: "Stok Menipis",
      nilai: String(d.kpi.stokMenipis),
      sub: "dari " + d.kpi.totalProduk + " produk aktif",
      ikon: PackageX,
      kartu: "bg-linear-to-br from-accent-strong to-accent-deeper text-white",
      redup: "text-red-100",
    },
    {
      label: "Produk Aktif",
      nilai: String(d.cepat.produkAktif),
      sub: "produk siap dijual",
      ikon: Boxes,
      kartu: "bg-linear-to-br from-slate-500 to-slate-700 text-white",
      redup: "text-slate-200",
    },
    {
      label: "Rata-rata Transaksi",
      nilai: rupiah(d.cepat.rataTransaksi),
      sub: "nilai nota rata-rata",
      ikon: Wallet,
      kartu: "bg-linear-to-br from-accent-deeper to-brand-ink text-white",
      redup: "text-red-100",
    },
  ];
  const kpi = lihatModal ? kpiSemua : kpiRingkas;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-slate-900">Ringkasan Toko</h2>
          <p className="text-sm text-slate-500">Semua angka dihitung langsung dari data toko.</p>
        </div>
      </div>

      {/* baris atas: KPI */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {kpi.map((k) => (
          <div
            key={k.label}
            className={"relative overflow-hidden rounded-xl border border-line p-4 shadow-sm " + k.kartu}
          >
            <div className="flex items-start justify-between gap-2">
              <p className="min-h-8 text-xs font-medium leading-tight opacity-90">{k.label}</p>
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-surface/20">
                <k.ikon className="size-4" />
              </span>
            </div>
            <p className="angka mt-2 text-2xl font-semibold leading-tight tabular-nums">{k.nilai}</p>
            <p className={"mt-1 text-[11px] " + k.redup}>{k.sub}</p>
          </div>
        ))}
      </div>

      {/* baris tengah */}
      <div className="grid gap-4 lg:grid-cols-3">
        <section className="rounded-xl border border-line bg-surface p-4 shadow-sm">
          <h3 className="text-sm font-semibold text-slate-800">Performa per Cabang</h3>
          <ul className="mt-3 space-y-2.5">
            {d.perCabang.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-3 border-b border-line pb-2 last:border-0 last:pb-0">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-800">{c.nama}</p>
                  <p className="text-[11px] text-slate-500">
                    {c.trxHari} transaksi hari ini - bulan {rupiah(c.omzetBulan)}
                  </p>
                </div>
                <p className="angka shrink-0 text-sm font-semibold tabular-nums text-slate-900">
                  {rupiah(c.omzetHari)}
                </p>
              </li>
            ))}
          </ul>

          <h3 className="mt-5 text-sm font-semibold text-slate-800">Performa Staf Kasir</h3>
          <ul className="mt-3 space-y-2">
            {d.perStaf.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm text-slate-700">{s.nama}</p>
                  <p className="text-[11px] text-slate-500">{s.trx} transaksi</p>
                </div>
                <p className="angka shrink-0 text-sm font-medium tabular-nums text-slate-800">
                  {rupiah(s.omzet)}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <section className="space-y-4 rounded-xl border border-line bg-surface p-4 shadow-sm">
          <h3 className="text-sm font-semibold text-slate-800">Target & Efisiensi</h3>
          <Ring
            persen={d.target.capaianPersen}
            label="Target omzet bulan ini"
            detail={rupiah(d.target.omzetBulan) + " dari " + rupiah(d.target.target)}
            warna="var(--color-brand)"
          />
          {lihatModal && (
            <Ring
              persen={d.margin.persen}
              label="Rasio margin kotor"
              detail={"HPP bulan ini " + rupiah(d.margin.hpp)}
              warna="var(--color-accent-strong)"
            />
          )}
        </section>

        <section className="rounded-xl border border-line bg-surface p-4 shadow-sm">
          <h3 className="text-sm font-semibold text-slate-800">Indikator Cepat</h3>
          <dl className="mt-3 space-y-2.5 text-sm">
            <div className="flex items-center justify-between">
              <dt className="flex items-center gap-2 text-slate-500">
                <Boxes className="size-4" /> Produk aktif
              </dt>
              <dd className="angka font-semibold tabular-nums">{d.cepat.produkAktif}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="flex items-center gap-2 text-slate-500">
                <Users className="size-4" /> Pelanggan
              </dt>
              <dd className="angka font-semibold tabular-nums">{d.cepat.pelanggan}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="flex items-center gap-2 text-slate-500">
                <ReceiptText className="size-4" /> Rata-rata transaksi
              </dt>
              <dd className="angka font-semibold tabular-nums">{rupiah(d.cepat.rataTransaksi)}</dd>
            </div>
            {lihatModal && (
              <div className="flex items-center justify-between">
                <dt className="flex items-center gap-2 text-slate-500">
                  <Wallet className="size-4" /> Biaya operasional bulan ini
                </dt>
                <dd className="angka font-semibold tabular-nums">{rupiah(d.cepat.biayaBulan)}</dd>
              </div>
            )}
          </dl>
          <dl className="mt-3 grid grid-cols-2 gap-2 border-t border-line pt-3 text-xs text-slate-500">
            <div className="flex justify-between gap-2">
              <dt>Produk</dt>
              <dd className="angka font-medium tabular-nums text-slate-800">{d.cepat.master.produk}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt>Pelanggan</dt>
              <dd className="angka font-medium tabular-nums text-slate-800">{d.cepat.master.pelanggan}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt>Supplier</dt>
              <dd className="angka font-medium tabular-nums text-slate-800">{d.cepat.master.supplier}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt>Cabang</dt>
              <dd className="angka font-medium tabular-nums text-slate-800">{d.cepat.master.cabang}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt>Kategori produk</dt>
              <dd className="angka font-medium tabular-nums text-slate-800">{d.cepat.master.kategoriProduk}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt>Kategori biaya</dt>
              <dd className="angka font-medium tabular-nums text-slate-800">{d.cepat.master.kategoriBiaya}</dd>
            </div>
          </dl>
          {d.cepat.produkMenipis.length > 0 && (
            <div className="mt-4 rounded-lg bg-rose-50 p-3">
              <p className="flex items-center gap-1.5 text-xs font-medium text-rose-700">
                <AlertTriangle className="size-3.5" /> Stok perlu restock
              </p>
              <p className="mt-1 text-xs text-rose-600">{d.cepat.produkMenipis.join(", ")}</p>
            </div>
          )}
        </section>
      </div>

      {/* grafik 7 hari */}
      <section className="rounded-xl border border-line bg-surface p-4 shadow-sm">
        <div className="flex items-baseline justify-between">
          <h3 className="text-sm font-semibold text-slate-800">Grafik Penjualan 7 Hari</h3>
          <span className="text-xs text-slate-500">total omzet per hari</span>
        </div>
        <div className="mt-4 flex h-40 items-end gap-2 sm:gap-4">
          {d.grafik.map((g) => {
            const tinggi = maxGrafik > 0 ? Math.max((g.total / maxGrafik) * 100, 3) : 0;
            return (
              <div key={g.tgl} className="flex flex-1 flex-col items-center gap-1">
                <span className="angka text-[10px] text-slate-500">
                  {g.total > 0 ? rupiah(g.total) : ""}
                </span>
                <div className="flex h-28 w-full items-end">
                  {maxGrafik > 0 ? (
                    <div
                      className="w-full rounded-t bg-linear-to-t from-blue-700 to-blue-500"
                      style={{ height: tinggi + "%" }}
                      title={g.label + ": " + rupiah(g.total)}
                    />
                  ) : (
                    <div className="h-1.5 w-full rounded-t border border-dashed border-slate-300" />
                  )}
                </div>
                <span className="text-[10px] text-slate-500">{g.label}</span>
              </div>
            );
          })}
        </div>
        {maxGrafik === 0 && (
          <p className="mt-2 text-center text-xs text-slate-500">
            Belum ada penjualan 7 hari terakhir. Grafik terisi setelah transaksi kasir masuk.
          </p>
        )}
      </section>

      {/* strip status operasional */}
      <div className="grid gap-3 rounded-xl border border-line bg-surface p-4 shadow-sm sm:grid-cols-3 lg:grid-cols-5">
        {[
          { label: "Transaksi hari ini", nilai: d.strip.transaksi, ikon: ReceiptText, fg: "text-blue-600" },
          { label: "Antrean restock", nilai: d.strip.antreanRestock, ikon: ShoppingCart, fg: "text-indigo-600" },
          { label: "Retur bulan ini", nilai: d.strip.returBulan, ikon: RotateCcw, fg: "text-amber-600" },
          { label: "Item opname", nilai: d.strip.opname, ikon: ClipboardList, fg: "text-slate-600" },
          { label: "Alert aktif", nilai: d.strip.alert, ikon: AlertTriangle, fg: "text-red-600" },
        ].map((s) => (
          <div key={s.label} className="flex items-center gap-3">
            <s.ikon className={"size-5 shrink-0 " + s.fg} />
            <div>
              <p className="angka text-lg font-semibold leading-tight tabular-nums text-slate-900">
                {s.nilai}
              </p>
              <p className="text-[11px] text-slate-500">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* tabel ringkas: stok menipis & hutang jatuh tempo */}
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="overflow-x-auto rounded-xl border border-line bg-surface shadow-sm">
          <h3 className="flex items-center gap-1.5 border-b border-line px-4 py-3 text-sm font-semibold text-slate-800">
            <PackageX className="size-4 text-accent-strong" /> Stok Menipis
          </h3>
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-ink-muted">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Produk</th>
                <th className="px-4 py-2.5 text-right font-semibold">Stok</th>
                <th className="px-4 py-2.5 text-right font-semibold">Min</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {d.tabel.menipis.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-4 py-6 text-center text-slate-500">
                    Semua stok di atas batas minimum.
                  </td>
                </tr>
              )}
              {d.tabel.menipis.map((m) => (
                <tr key={m.id} className="h-row">
                  <td className="px-4 py-2.5">
                    <span className="block font-medium text-slate-800">{m.nama}</span>
                    <span className="text-[11px] text-ink-muted">{m.kode}</span>
                  </td>
                  <td className="angka px-4 py-2.5 text-right font-semibold tabular-nums text-accent-strong">
                    {m.qty}
                  </td>
                  <td className="angka px-4 py-2.5 text-right tabular-nums text-slate-500">{m.min}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="overflow-x-auto rounded-xl border border-line bg-surface shadow-sm">
          <h3 className="flex items-center gap-1.5 border-b border-line px-4 py-3 text-sm font-semibold text-slate-800">
            <AlertTriangle className="size-4 text-warn" /> Hutang Jatuh Tempo
          </h3>
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-ink-muted">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Supplier</th>
                <th className="px-4 py-2.5 font-semibold">Jatuh Tempo</th>
                <th className="px-4 py-2.5 text-right font-semibold">Sisa</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {d.tabel.jatuhTempo.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-4 py-6 text-center text-slate-500">
                    Tidak ada hutang yang jatuh tempo 7 hari ke depan.
                  </td>
                </tr>
              )}
              {d.tabel.jatuhTempo.map((h) => (
                <tr key={h.id} className="h-row">
                  <td className="px-4 py-2.5 font-medium text-slate-800">{h.supplier}</td>
                  <td className="px-4 py-2.5 text-slate-600">{tglId(h.jatuh_tempo)}</td>
                  <td className="angka px-4 py-2.5 text-right font-semibold tabular-nums text-slate-900">
                    {rupiah(h.sisa)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
}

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
      <div className="relative size-24 shrink-0">
        <svg viewBox="0 0 84 84" className="-rotate-90" role="img" aria-label={label + " " + persen + "%"}>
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
            className="transition-[stroke-dashoffset] duration-500"
          />
        </svg>
        <span className="angka absolute inset-0 flex items-center justify-center text-sm font-semibold tabular-nums text-slate-900">
          {Math.round(persen)}%
        </span>
      </div>
      <div className="min-w-0">
        <p className="text-xs text-ink-muted">{label}</p>
        <p className="mt-0.5 truncate text-[11px] text-slate-500" title={detail}>
          {detail}
        </p>
      </div>
    </div>
  );
}

function GrafikTujuhHari({
  data,
  max,
}: {
  data: { tgl: string; label: string; total: number }[];
  max: number;
}) {
  const W = 700;
  const H = 200;
  const kiri = 8;
  const kanan = 8;
  const atas = 22;
  const bawah = 30;
  const areaL = kiri;
  const areaR = W - kanan;
  const areaT = atas;
  const areaB = H - bawah;
  const banyak = data.length || 1;
  const lebarSlot = (areaR - areaL) / banyak;
  const lebarBar = Math.min(lebarSlot * 0.56, 52);
  const skala = (nilai: number) => areaB - (nilai / (max || 1)) * (areaB - areaT);

  return (
    <div className="relative mt-3">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-48 w-full"
        role="img"
        aria-label="Grafik batang omzet 7 hari terakhir"
      >
        <defs>
          <linearGradient id="grad-bar" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-brand)" />
            <stop offset="100%" stopColor="var(--color-brand-deep)" />
          </linearGradient>
        </defs>

        {/* garis bantu + baseline */}
        {[0, 0.5, 1].map((f) => {
          const y = areaT + f * (areaB - areaT);
          return (
            <line
              key={f}
              x1={areaL}
              y1={y}
              x2={areaR}
              y2={y}
              stroke="var(--color-line)"
              strokeWidth={f === 1 ? 1.5 : 1}
              strokeDasharray={f === 1 ? undefined : "4 4"}
            />
          );
        })}

        {max > 0 &&
          data.map((g, i) => {
            const x = areaL + i * lebarSlot + (lebarSlot - lebarBar) / 2;
            const y = skala(g.total);
            const tinggi = Math.max(areaB - y, 0);
            return (
              <g key={g.tgl}>
                <rect
                  x={x}
                  y={y}
                  width={lebarBar}
                  height={tinggi}
                  rx={4}
                  fill="url(#grad-bar)"
                  className="transition-opacity hover:opacity-80"
                >
                  <title>{g.label + ": " + rupiah(g.total)}</title>
                </rect>
                {g.total > 0 && (
                  <text
                    x={x + lebarBar / 2}
                    y={Math.max(y - 5, areaT)}
                    textAnchor="middle"
                    className="angka fill-slate-500 text-[9px]"
                  >
                    {rupiah(g.total)}
                  </text>
                )}
              </g>
            );
          })}

        {data.map((g, i) => (
          <text
            key={"x-" + g.tgl}
            x={areaL + i * lebarSlot + lebarSlot / 2}
            y={H - 8}
            textAnchor="middle"
            className="fill-slate-500 text-[10px]"
          >
            {g.label}
          </text>
        ))}
      </svg>

      {max === 0 && (
        <div className="pointer-events-none absolute inset-x-0 top-[38%] text-center">
          <p className="text-xs font-medium text-slate-600">Belum ada penjualan 7 hari terakhir</p>
          <p className="mt-0.5 text-[11px] text-ink-muted">
            Garis baseline datar sampai transaksi kasir pertama masuk.
          </p>
        </div>
      )}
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
      kartu: "bg-linear-to-br from-teal-600 to-teal-800 text-white",
      redup: "text-teal-100",
    },
    {
      label: "Stok Menipis",
      nilai: String(d.kpi.stokMenipis),
      sub: "dari " + d.kpi.totalProduk + " produk aktif",
      ikon: PackageX,
      kartu: "bg-linear-to-br from-brand-deep to-slate-800 text-white",
      redup: "text-blue-100",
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
      kartu: "bg-linear-to-br from-teal-600 to-teal-800 text-white",
      redup: "text-teal-100",
    },
    {
      label: "Rata-rata Transaksi",
      nilai: rupiah(d.cepat.rataTransaksi),
      sub: "nilai nota rata-rata",
      ikon: Wallet,
      kartu: "bg-linear-to-br from-brand-deep to-slate-800 text-white",
      redup: "text-blue-100",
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
      <div className="grid min-w-0 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-5">
        {kpi.map((k) => (
          <div
            key={k.label}
            className={
              "relative flex h-full min-h-24 min-w-0 flex-col overflow-hidden rounded-2xl border border-line p-3.5 shadow-sm sm:min-h-32 sm:p-4 " +
              k.kartu
            }
          >
            <div className="flex items-start justify-between gap-2">
              <p className="min-w-0 flex-1 truncate text-xs font-medium leading-tight opacity-90" title={k.label}>{k.label}</p>
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-surface/20">
                <k.ikon className="size-4" />
              </span>
            </div>
            <p className="angka mt-auto truncate text-xl font-semibold leading-tight tabular-nums sm:text-2xl">{k.nilai}</p>
            <p className={"mt-1 truncate text-[11px] " + k.redup}>{k.sub}</p>
          </div>
        ))}
      </div>

      {/* baris tengah */}
      <div className="grid gap-4 lg:grid-cols-3">
        <section className="min-w-0 rounded-xl border border-line bg-surface p-4 shadow-sm">
          <h3 className="text-sm font-semibold text-slate-800">Performa per Cabang</h3>
          <ul className="mt-3 space-y-2.5">
            {d.perCabang.map((c) => (
              <li
                key={c.id}
                className="flex items-center justify-between gap-3 border-b border-line pb-2.5 last:border-0 last:pb-0"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-800">{c.nama}</p>
                  <p className="mt-0.5 text-[11px] text-ink-muted">
                    omzet bulan {rupiah(c.omzetBulan)}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2 max-sm:flex-col max-sm:items-end max-sm:gap-0.5">
                  <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-medium tabular-nums text-brand">
                    {c.trxHari} trx
                  </span>
                  <p className="angka text-right text-sm font-semibold tabular-nums whitespace-nowrap text-slate-900 sm:w-28">
                    {rupiah(c.omzetHari)}
                  </p>
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-5 border-t border-line pt-4">
            <h3 className="text-sm font-semibold text-slate-800">Performa Staf Kasir</h3>
            <ul className="mt-3 space-y-2.5">
              {d.perStaf.map((s) => (
                <li
                  key={s.id}
                  className="flex items-center justify-between gap-3 border-b border-line pb-2.5 last:border-0 last:pb-0"
                >
                  <p className="min-w-0 flex-1 truncate text-sm text-slate-700">{s.nama}</p>
                  <div className="flex shrink-0 items-center gap-2 max-sm:flex-col max-sm:items-end max-sm:gap-0.5">
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium tabular-nums text-slate-600">
                      {s.trx} trx
                    </span>
                    <p className="angka text-right text-sm font-medium tabular-nums whitespace-nowrap text-slate-800 sm:w-28">
                      {rupiah(s.omzet)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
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

        <section className="min-w-0 rounded-xl border border-line bg-surface p-4 shadow-sm">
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

          <dl className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line text-xs">
            {[
              { label: "Produk", nilai: d.cepat.master.produk },
              { label: "Pelanggan", nilai: d.cepat.master.pelanggan },
              { label: "Supplier", nilai: d.cepat.master.supplier },
              { label: "Cabang", nilai: d.cepat.master.cabang },
              { label: "Kategori produk", nilai: d.cepat.master.kategoriProduk },
              { label: "Kategori biaya", nilai: d.cepat.master.kategoriBiaya },
            ].map((m) => (
              <div key={m.label} className="flex items-center justify-between gap-2 bg-surface px-2.5 py-2">
                <dt className="truncate text-ink-muted">{m.label}</dt>
                <dd className="angka shrink-0 font-semibold tabular-nums text-slate-800">{m.nilai}</dd>
              </div>
            ))}
          </dl>

          {d.cepat.produkMenipis.length > 0 && (
            <div className="mt-4 rounded-lg border border-red-200 bg-rose-50 p-3">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-accent-strong">
                <AlertTriangle className="size-3.5 shrink-0" /> Stok perlu restock
              </p>
              <p className="mt-1 line-clamp-2 text-xs text-red-700">{d.cepat.produkMenipis.join(", ")}</p>
              <a
                href="#stok-menipis"
                className="mt-2 inline-flex h-8 items-center rounded-lg bg-accent-strong px-3 text-xs font-semibold text-white hover:bg-accent-deeper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-strong/40"
              >
                Lihat daftar stok menipis
              </a>
            </div>
          )}
        </section>
      </div>

      {/* grafik 7 hari */}
      <section className="min-w-0 rounded-xl border border-line bg-surface p-4 shadow-sm">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-800">Grafik Penjualan 7 Hari</h3>
          <span className="text-xs text-ink-muted">total omzet per hari (Rupiah)</span>
        </div>

        <GrafikTujuhHari data={d.grafik} max={maxGrafik} />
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
        <section
          id="stok-menipis"
          className="scroll-mt-20 overflow-x-auto rounded-xl border border-line bg-surface shadow-sm"
        >
          <h3 className="flex items-center gap-1.5 border-b border-line px-4 py-3 text-sm font-semibold text-slate-800">
            <PackageX className="size-4 text-accent-strong" /> Stok Menipis
          </h3>
          <ul className="divide-y divide-slate-100 md:hidden">
            {d.tabel.menipis.length === 0 && (
              <li className="px-4 py-6 text-center text-sm text-slate-500">
                Semua stok di atas batas minimum.
              </li>
            )}
            {d.tabel.menipis.map((m) => (
              <li key={m.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-800">{m.nama}</p>
                  <p className="text-[11px] text-ink-muted">{m.kode}</p>
                </div>
                <p className="angka shrink-0 text-right text-sm font-semibold tabular-nums text-accent-strong">
                  {m.qty}
                  <span className="block text-[11px] font-normal text-slate-500">min {m.min}</span>
                </p>
              </li>
            ))}
          </ul>
          <div className="hidden overflow-x-auto md:block">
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
          </div>
        </section>

        <section className="overflow-x-auto rounded-xl border border-line bg-surface shadow-sm">
          <h3 className="flex items-center gap-1.5 border-b border-line px-4 py-3 text-sm font-semibold text-slate-800">
            <AlertTriangle className="size-4 text-warn" /> Hutang Jatuh Tempo
          </h3>
          <ul className="divide-y divide-slate-100 md:hidden">
            {d.tabel.jatuhTempo.length === 0 && (
              <li className="px-4 py-6 text-center text-sm text-slate-500">
                Tidak ada hutang yang jatuh tempo 7 hari ke depan.
              </li>
            )}
            {d.tabel.jatuhTempo.map((h) => (
              <li key={h.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-800">{h.supplier}</p>
                  <p className="text-[11px] text-ink-muted">Jatuh tempo {tglId(h.jatuh_tempo)}</p>
                </div>
                <p className="angka shrink-0 text-right text-sm font-semibold tabular-nums text-slate-900">
                  {rupiah(h.sisa)}
                </p>
              </li>
            ))}
          </ul>
          <div className="hidden overflow-x-auto md:block">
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
          </div>
        </section>
      </div>
    </div>
  );
}

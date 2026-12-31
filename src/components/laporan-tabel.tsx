"use client";

import { useMemo, useState } from "react";
import { Download, Inbox, Printer } from "lucide-react";

export type FormatKolom = "teks" | "rupiah" | "angka" | "tanggal";

export interface KolomLaporan {
  key: string;
  label: string;
  format?: FormatKolom;
  align?: "left" | "right";
}

type Nilai = string | number | null | undefined;

const rp = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 });

function tampil(v: Nilai, f: FormatKolom = "teks") {
  if (v === null || v === undefined || v === "") return "-";
  if (f === "rupiah") return "Rp " + rp.format(Number(v) || 0);
  if (f === "angka") return rp.format(Number(v) || 0);
  if (f === "tanggal") return new Date(String(v)).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
  return String(v);
}

const PERIODE = [
  { key: "semua", label: "Semua" },
  { key: "hari", label: "Hari Ini" },
  { key: "minggu", label: "Minggu Ini" },
  { key: "bulan", label: "Bulan Ini" },
] as const;

type PeriodeKey = (typeof PERIODE)[number]["key"];

/** Tabel laporan standar: export Excel (SheetJS) + cetak/PDF lewat print CSS. */
export function LaporanTabel({
  judul,
  kolom,
  baris,
  ringkasan,
  namaFile,
  filter,
  idForm,
  pesanKosong,
}: {
  judul: string;
  kolom: KolomLaporan[];
  baris: Record<string, Nilai>[];
  ringkasan?: { label: string; value: string }[];
  namaFile: string;
  /** Kontrol filter / judul tambahan di sisi kiri toolbar. */
  filter?: React.ReactNode;
  /** Id form tujuan tombol empty state (fokus + gulir ke form input). */
  idForm?: string;
  pesanKosong?: string;
}) {
  const [periode, setPeriode] = useState<PeriodeKey>("semua");
  const keyTanggal = kolom.find((k) => k.format === "tanggal")?.key;

  const barisTampil = useMemo(() => {
    if (!keyTanggal || periode === "semua") return baris;
    const kini = new Date();
    const awalHari = new Date(kini.getFullYear(), kini.getMonth(), kini.getDate()).getTime();
    const awalMinggu = awalHari - ((kini.getDay() + 6) % 7) * 86400000;
    const awalBulan = new Date(kini.getFullYear(), kini.getMonth(), 1).getTime();
    const batas = periode === "hari" ? awalHari : periode === "minggu" ? awalMinggu : awalBulan;
    return baris.filter((r) => {
      const t = new Date(String(r[keyTanggal] ?? "")).getTime();
      return !Number.isNaN(t) && t >= batas;
    });
  }, [baris, keyTanggal, periode]);

  async function exportExcel() {
    const XLSX = await import("xlsx");
    const data = barisTampil.map((r) => {
      const o: Record<string, Nilai> = {};
      for (const k of kolom) o[k.label] = r[k.key] ?? null;
      return o;
    });
    const ws = XLSX.utils.json_to_sheet(data, { header: kolom.map((k) => k.label) });
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, judul.slice(0, 28) || "Laporan");
    XLSX.writeFile(wb, namaFile + ".xlsx");
  }

  const kosong = barisTampil.length === 0;

  return (
    <div className="space-y-3">
      <div className="no-print flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          {filter}
          {ringkasan && ringkasan.length > 0 ? (
            <div className="hidden flex-wrap gap-2 md:flex">
              {ringkasan.map((r) => (
                <div key={r.label} className="rounded-lg border border-line bg-surface px-3 py-1.5 shadow-sm">
                  <p className="text-[11px] text-ink-muted">{r.label}</p>
                  <p className="angka text-sm font-semibold tabular-nums text-slate-900">{r.value}</p>
                </div>
              ))}
            </div>
          ) : null}
        </div>
        <div className="flex gap-2 print:hidden">
          <button
            onClick={exportExcel}
            className="flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-xs font-medium text-slate-600 hover:bg-slate-50"
          >
            <Download className="size-4" /> Export Excel
          </button>
          <button
            onClick={() => window.print()}
            className="flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-xs font-medium text-slate-600 hover:bg-slate-50"
          >
            <Printer className="size-4" /> Cetak / PDF
          </button>
        </div>
      </div>

      {ringkasan && ringkasan.length > 0 ? (
        <dl className="no-print divide-y divide-slate-100 overflow-hidden rounded-xl border border-line bg-surface shadow-sm md:hidden">
          {ringkasan.map((r) => (
            <div key={r.label} className="flex items-center justify-between gap-3 px-3 py-2">
              <dt className="text-xs text-ink-muted">{r.label}</dt>
              <dd className="angka text-sm font-semibold tabular-nums text-slate-900">{r.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}

      {keyTanggal && (
        <div
          className="no-print inline-flex flex-wrap gap-1 rounded-lg border border-line bg-surface p-1"
          role="group"
          aria-label="Filter periode"
        >
          {PERIODE.map((p) => (
            <button
              key={p.key}
              type="button"
              onClick={() => setPeriode(p.key)}
              aria-pressed={periode === p.key}
              className={
                "h-8 rounded-md px-3 text-xs font-medium transition-colors " +
                (periode === p.key ? "bg-brand text-white" : "text-slate-600 hover:bg-slate-100")
              }
            >
              {p.label}
            </button>
          ))}
        </div>
      )}

      {/* kartu mobile */}
      <ul className="no-print space-y-2 md:hidden">
        {kosong && (
          <li className="rounded-xl border border-line bg-surface p-6 text-center shadow-sm">
            <div className="mx-auto flex max-w-sm flex-col items-center gap-2">
              <span className="flex size-10 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                <Inbox className="size-5" />
              </span>
              <p className="text-sm font-medium text-slate-700">
                {pesanKosong ?? "Tidak ada data untuk filter ini."}
              </p>
              {idForm && (
                <button
                  type="button"
                  onClick={() => {
                    const el = document.getElementById(idForm);
                    el?.scrollIntoView({ behavior: "smooth", block: "center" });
                    el?.querySelector<HTMLElement>("select, input, textarea")?.focus();
                  }}
                  className="mt-1 inline-flex h-9 items-center rounded-lg bg-accent-strong px-3 text-xs font-semibold text-white hover:bg-accent-deeper"
                >
                  Isi form
                </button>
              )}
            </div>
          </li>
        )}
        {barisTampil.map((r, i) => (
          <li key={i} className="rounded-xl border border-line bg-surface p-3 shadow-sm">
            <p className="truncate text-sm font-medium text-slate-900">
              {tampil(r[kolom[0].key], kolom[0].format)}
            </p>
            <dl className="mt-1.5 space-y-1">
              {kolom.slice(1).map((k) => (
                <div key={k.key} className="flex items-start justify-between gap-3 text-xs">
                  <dt className="shrink-0 text-ink-muted">{k.label}</dt>
                  <dd
                    className={
                      "min-w-0 text-right " +
                      (k.format === "rupiah" || k.format === "angka"
                        ? "angka font-medium tabular-nums text-slate-900"
                        : "text-slate-700")
                    }
                  >
                    {tampil(r[k.key], k.format)}
                  </dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>

      <div className="area-cetak hidden max-h-[70vh] overflow-auto rounded-xl border border-line bg-surface shadow-sm md:block print:block">
        <table className="w-full text-sm">
          <thead className="sticky top-0 z-10 bg-slate-50 text-left text-xs uppercase tracking-wide text-ink-muted shadow-[inset_0_-1px_0_0_var(--color-line)]">
            <tr>
              {kolom.map((k, ki) => (
                <th
                  key={k.key}
                  className={
                    "whitespace-nowrap px-3 py-3 font-semibold " +
                    (ki === 0 ? "sticky left-0 z-20 bg-slate-50 shadow-[inset_-1px_0_0_0_var(--color-line)] " : "") +
                    (k.align === "right" || k.format === "rupiah" || k.format === "angka" ? "text-right" : "")
                  }
                >
                  {k.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {kosong && (
              <tr>
                <td colSpan={kolom.length} className="px-3 py-12 text-center">
                  <div className="mx-auto flex max-w-sm flex-col items-center gap-2">
                    <span className="flex size-10 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                      <Inbox className="size-5" />
                    </span>
                    <p className="text-sm font-medium text-slate-700">
                      {pesanKosong ?? "Tidak ada data untuk filter ini."}
                    </p>
                    <p className="text-xs text-ink-muted">
                      Ubah filter, atau tambahkan data baru lewat form di atas.
                    </p>
                    {idForm && (
                      <button
                        type="button"
                        onClick={() => {
                          const el = document.getElementById(idForm);
                          el?.scrollIntoView({ behavior: "smooth", block: "center" });
                          el?.querySelector<HTMLElement>("select, input, textarea")?.focus();
                        }}
                        className="mt-1 inline-flex h-9 items-center rounded-lg bg-accent-strong px-3 text-xs font-semibold text-white hover:bg-accent-deeper"
                      >
                        Isi form
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            )}
            {barisTampil.map((r, i) => (
              <tr key={i} className="h-row hover:bg-slate-50">
                {kolom.map((k, ki) => (
                  <td
                    key={k.key}
                    className={
                      (ki === 0 ? "sticky left-0 z-10 bg-surface " : "") +
                      "px-3 py-3 " +
                      (k.format === "rupiah" || k.format === "angka"
                        ? "angka whitespace-nowrap text-right tabular-nums "
                        : "text-slate-700 ") +
                      (k.align === "right" ? "text-right" : "")
                    }
                  >
                    {tampil(r[k.key], k.format)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="no-print text-xs text-ink-muted">{barisTampil.length} baris data</p>
      <div className="hidden print:block">
        <p className="mt-2 text-xs text-slate-500" suppressHydrationWarning>
          {judul} - dicetak {new Date().toLocaleString("id-ID")}
        </p>
      </div>
    </div>
  );
}

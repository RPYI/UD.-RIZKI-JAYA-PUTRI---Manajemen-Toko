"use client";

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
  async function exportExcel() {
    const XLSX = await import("xlsx");
    const data = baris.map((r) => {
      const o: Record<string, Nilai> = {};
      for (const k of kolom) o[k.label] = r[k.key] ?? null;
      return o;
    });
    const ws = XLSX.utils.json_to_sheet(data, { header: kolom.map((k) => k.label) });
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, judul.slice(0, 28) || "Laporan");
    XLSX.writeFile(wb, namaFile + ".xlsx");
  }

  return (
    <div className="space-y-3">
      <div className="no-print flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
        {filter}
        {ringkasan && ringkasan.length > 0 ? (
          <div className="flex flex-wrap gap-2">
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

      <div className="area-cetak max-h-[70vh] overflow-auto rounded-xl border border-line bg-surface shadow-sm">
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
            {baris.length === 0 && (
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
            {baris.map((r, i) => (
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
      <p className="no-print text-xs text-ink-muted">{baris.length} baris data</p>
      <div className="hidden print:block">
        <p className="mt-2 text-xs text-slate-500">{judul} - dicetak {new Date().toLocaleString("id-ID")}</p>
      </div>
    </div>
  );
}

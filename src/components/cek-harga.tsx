"use client";

import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { Download, Printer, Search, X } from "lucide-react";

export interface BarisCek {
  id: string;
  kode: string;
  nama: string;
  kategori: string;
  satuan: string;
  harga_jual: number;
  stok_min: number;
  aktif: boolean;
  stok: Record<string, number>;
  hpp?: number;
  margin?: number;
}

const rp = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 });

export function CekHarga({
  baris,
  cabang,
  cabangAktif,
  lihatHpp,
}: {
  baris: BarisCek[];
  cabang: { id: string; nama: string }[];
  cabangAktif: string;
  lihatHpp: boolean;
}) {
  const [cari, setCari] = useState("");
  const [kategori, setKategori] = useState("");
  const [status, setStatus] = useState<"semua" | "aktif" | "nonaktif">("semua");
  const [hanyaStok, setHanyaStok] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  // mengetik tetap responsif: filter berat jalan setelah input tenang
  const cariTunda = useDeferredValue(cari);

  // pintasan "/" fokus ke pencarian
  useEffect(() => {
    function tekan(e: KeyboardEvent) {
      const t = e.target as HTMLElement | null;
      const sedangKetik =
        t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable);
      if (e.key === "/" && !sedangKetik) {
        e.preventDefault();
        inputRef.current?.focus();
      }
      if (e.key === "Escape" && t === inputRef.current) {
        setCari("");
        inputRef.current?.blur();
      }
    }
    window.addEventListener("keydown", tekan);
    return () => window.removeEventListener("keydown", tekan);
  }, []);

  const daftarKategori = useMemo(
    () => Array.from(new Set(baris.map((b) => b.kategori))).sort(),
    [baris],
  );

  const hasil = useMemo(() => {
    const q = cariTunda.trim().toLowerCase();
    return baris
      .filter((b) => {
        if (
          q &&
          !b.nama.toLowerCase().includes(q) &&
          !b.kode.toLowerCase().includes(q) &&
          !String(b.harga_jual).includes(q) &&
          !rp.format(b.harga_jual).includes(q)
        )
          return false;
        if (kategori && b.kategori !== kategori) return false;
        if (status === "aktif" && !b.aktif) return false;
        if (status === "nonaktif" && b.aktif) return false;
        if (hanyaStok) {
          const total = Object.values(b.stok).reduce((a, v) => a + v, 0);
          if (total <= 0) return false;
        }
        return true;
      })
      .sort((a, b) => a.nama.localeCompare(b.nama, "id"));
  }, [baris, cariTunda, kategori, status, hanyaStok]);

  const filterAktif = Boolean(cari || kategori || status !== "semua" || hanyaStok);

  async function exportExcel() {
    const XLSX = await import("xlsx");
    const data = hasil.map((b) => {
      const o: Record<string, string | number> = {
        SKU: b.kode,
        Nama: b.nama,
        Kategori: b.kategori,
        Satuan: b.satuan,
        "Harga Jual": b.harga_jual,
      };
      if (lihatHpp) {
        o["Harga Beli (HPP)"] = b.hpp ?? 0;
        o["Margin (%)"] = b.margin ?? 0;
      }
      for (const c of cabang) o["Stok " + c.nama] = b.stok[c.id] ?? 0;
      o["Total Stok"] = Object.values(b.stok).reduce((a, v) => a + v, 0);
      o["Stok Min"] = b.stok_min;
      o.Status = b.aktif ? "Aktif" : "Nonaktif";
      return o;
    });
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Cek Harga");
    XLSX.writeFile(wb, "cek-harga-stok.xlsx");
  }

  const kelasKontrol =
    "h-9 rounded-lg border border-line bg-surface px-2.5 text-xs font-medium text-slate-700 focus:border-brand focus:outline-none";

  return (
    <div className="space-y-3">
      {/* toolbar filter */}
      <div className="no-print flex flex-wrap items-center gap-2 rounded-xl border border-line bg-surface p-3 shadow-sm">
        <div className="relative min-w-56 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-muted" />
          <input
            ref={inputRef}
            value={cari}
            onChange={(e) => setCari(e.target.value)}
            placeholder="Cari nama, SKU/barcode, atau harga... (tekan /)"
            aria-label="Cari nama barang atau SKU"
            className="h-9 w-full rounded-lg border border-line bg-surface pl-9 pr-8 text-sm text-slate-800 focus:border-brand focus:outline-none"
          />
          {cari && (
            <button
              type="button"
              onClick={() => setCari("")}
              aria-label="Hapus pencarian"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>

        <select
          value={kategori}
          onChange={(e) => setKategori(e.target.value)}
          aria-label="Filter kategori"
          className={kelasKontrol}
        >
          <option value="">Semua kategori</option>
          {daftarKategori.map((k) => (
            <option key={k} value={k}>
              {k}
            </option>
          ))}
        </select>

        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as "semua" | "aktif" | "nonaktif")}
          aria-label="Filter status"
          className={kelasKontrol}
        >
          <option value="semua">Semua status</option>
          <option value="aktif">Aktif</option>
          <option value="nonaktif">Nonaktif</option>
        </select>

        <label className="flex h-9 items-center gap-1.5 rounded-lg border border-line px-2.5 text-xs font-medium text-slate-700">
          <input
            type="checkbox"
            checked={hanyaStok}
            onChange={(e) => setHanyaStok(e.target.checked)}
            className="size-4 accent-blue-600"
          />
          Stok tersedia
        </label>

        {filterAktif && (
          <button
            type="button"
            onClick={() => {
              setCari("");
              setKategori("");
              setStatus("semua");
              setHanyaStok(false);
            }}
            className="h-9 rounded-lg px-2.5 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-700"
          >
            Reset
          </button>
        )}

        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={exportExcel}
            className="flex h-9 items-center gap-1.5 rounded-lg border border-line px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download className="size-3.5" /> Export Excel
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="flex h-9 items-center gap-1.5 rounded-lg bg-brand px-3 text-xs font-semibold text-white hover:bg-brand-deep"
          >
            <Printer className="size-3.5" /> Cetak / PDF
          </button>
        </div>
      </div>

      <p className="no-print text-xs text-ink-muted">
        {hasil.length} dari {baris.length} produk - cabang aktif:{" "}
        <span className="font-medium text-slate-700">
          {cabang.find((c) => c.id === cabangAktif)?.nama ?? "-"}
        </span>
      </p>

      {/* daftar kartu mobile */}
      <ul className="no-print space-y-2 md:hidden">
        {hasil.length === 0 && (
          <li className="rounded-xl border border-line bg-surface p-6 text-center shadow-sm">
            <p className="text-sm font-medium text-slate-700">
              {filterAktif ? "Tidak ada produk yang cocok." : "Belum ada data produk."}
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              {filterAktif ? "Coba kata kunci lain atau reset filter." : "Tambahkan produk di Master Data."}
            </p>
          </li>
        )}
        {hasil.map((b) => {
          const total = Object.values(b.stok).reduce((a, v) => a + v, 0);
          const menipis = total <= b.stok_min;
          return (
            <li key={b.id} className="rounded-xl border border-line bg-surface p-3 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900">{b.nama}</p>
                  <p className="truncate text-[11px] text-ink-muted">
                    {b.kode} - {b.satuan} - {b.kategori}
                  </p>
                </div>
                <span
                  className={
                    "shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium " +
                    (b.aktif ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600")
                  }
                >
                  {b.aktif ? "Aktif" : "Nonaktif"}
                </span>
              </div>
              <div className="mt-2 flex items-end justify-between gap-2">
                <span className="angka text-base font-semibold tabular-nums text-slate-900">
                  Rp {rp.format(b.harga_jual)}
                </span>
                <span
                  className={
                    "angka rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums " +
                    (menipis ? "bg-red-50 text-accent-strong" : "bg-slate-100 text-slate-700")
                  }
                >
                  stok {total}
                </span>
              </div>
              {lihatHpp && (
                <p className="angka mt-1 text-[11px] tabular-nums text-slate-500">
                  Harga beli Rp {rp.format(b.hpp ?? 0)} - margin {b.margin ?? 0}%
                </p>
              )}
              <div className="mt-2 flex flex-wrap gap-1">
                {cabang.map((c) => (
                  <span
                    key={c.id}
                    className="angka rounded-md bg-slate-50 px-2 py-1 text-[11px] tabular-nums text-slate-600"
                  >
                    {c.nama}: <span className="font-semibold text-slate-800">{b.stok[c.id] ?? 0}</span>
                  </span>
                ))}
              </div>
            </li>
          );
        })}
      </ul>

      {/* tabel hasil (desktop + cetak) */}
      <div className="area-cetak hidden max-h-[70vh] overflow-auto rounded-xl border border-line bg-surface shadow-sm md:block print:block">
        <table className="w-full text-sm">
          <thead className="sticky top-0 z-10 bg-slate-50 text-left text-xs uppercase tracking-wide text-ink-muted shadow-[inset_0_-1px_0_0_var(--color-line)]">
            <tr>
              <th className="sticky left-0 z-20 bg-slate-50 px-3 py-3 font-semibold shadow-[inset_-1px_0_0_0_var(--color-line)]">
                Produk
              </th>
              <th className="whitespace-nowrap px-3 py-3 font-semibold">Kategori</th>
              <th className="whitespace-nowrap px-3 py-3 text-right font-semibold">Harga Jual</th>
              {lihatHpp && (
                <>
                  <th className="whitespace-nowrap px-3 py-3 text-right font-semibold">Harga Beli</th>
                  <th className="whitespace-nowrap px-3 py-3 text-right font-semibold">Margin</th>
                </>
              )}
              {cabang.map((c) => (
                <th key={c.id} className="whitespace-nowrap px-3 py-3 text-right font-semibold">
                  {c.nama}
                </th>
              ))}
              <th className="whitespace-nowrap px-3 py-3 text-right font-semibold">Total</th>
              <th className="whitespace-nowrap px-3 py-3 text-center font-semibold">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {hasil.length === 0 && (
              <tr>
                <td colSpan={6 + cabang.length + (lihatHpp ? 2 : 0)} className="px-3 py-10 text-center">
                  <p className="text-sm font-medium text-slate-700">
                    {filterAktif ? "Tidak ada produk yang cocok." : "Belum ada data produk."}
                  </p>
                  <p className="mt-1 text-xs text-ink-muted">
                    {filterAktif ? "Coba kata kunci lain atau reset filter." : "Tambahkan produk di Master Data."}
                  </p>
                </td>
              </tr>
            )}
            {hasil.map((b) => {
              const total = Object.values(b.stok).reduce((a, v) => a + v, 0);
              const menipis = total <= b.stok_min;
              return (
                <tr key={b.id} className="h-row hover:bg-slate-50">
                  <td className="sticky left-0 z-10 max-w-72 bg-surface px-3 py-3 shadow-[inset_-1px_0_0_0_var(--color-line)]">
                    <span className="block truncate font-medium text-slate-900" title={b.nama}>
                      {b.nama}
                    </span>
                    <span className="block truncate text-[11px] text-ink-muted">
                      {b.kode} - {b.satuan}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 text-slate-600">{b.kategori}</td>
                  <td className="angka whitespace-nowrap px-3 py-3 text-right font-semibold tabular-nums text-slate-900">
                    Rp {rp.format(b.harga_jual)}
                  </td>
                  {lihatHpp && (
                    <>
                      <td className="angka whitespace-nowrap px-3 py-3 text-right tabular-nums text-slate-600">
                        Rp {rp.format(b.hpp ?? 0)}
                      </td>
                      <td className="angka whitespace-nowrap px-3 py-3 text-right tabular-nums text-slate-600">
                        {b.margin ?? 0}%
                      </td>
                    </>
                  )}
                  {cabang.map((c) => {
                    const q = b.stok[c.id] ?? 0;
                    return (
                      <td
                        key={c.id}
                        className={
                          "angka whitespace-nowrap px-3 py-3 text-right tabular-nums " +
                          (q <= 0 ? "text-slate-400" : "text-slate-700")
                        }
                      >
                        {q}
                      </td>
                    );
                  })}
                  <td
                    className={
                      "angka whitespace-nowrap px-3 py-3 text-right font-semibold tabular-nums " +
                      (menipis ? "text-accent-strong" : "text-slate-900")
                    }
                  >
                    {total}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 text-center">
                    <span
                      className={
                        "inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium " +
                        (b.aktif
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-600")
                      }
                    >
                      {b.aktif ? "Aktif" : "Nonaktif"}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="hidden text-xs text-slate-500 print:block" suppressHydrationWarning>
        Cek Harga & Stok - UD. RIZKI JAYA PUTRI - dicetak {new Date().toLocaleString("id-ID")}
      </p>
    </div>
  );
}

"use client";

import { useDeferredValue, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, Download, Pencil, Plus, Printer, Search, Trash2, X } from "lucide-react";
import { hapusBanyak, hapusRow, simpanRow } from "@/lib/actions/crud";
import { rupiah } from "@/lib/utils";
import { toast } from "@/components/toast";
import { CurrencyInput } from "@/components/currency-input";

export interface Kolom {
  key: string;
  label: string;
  format?: "rupiah" | "badge" | "teks";
  /** key kolom lain yang ditampilkan kecil di bawah nilai utama (sub-line) */
  sub?: string;
}

export interface Field {
  key: string;
  label: string;
  jenis: "text" | "number" | "textarea" | "select" | "checkbox" | "date";
  wajib?: boolean;
  opsi?: { value: string; label: string }[];
  /** teks bantuan kecil di bawah input */
  bantuan?: string;
}

const POLA_RUPIAH = /(harga|hpp|nominal|jumlah|tarif|saldo|biaya|target|diskon|modal|limit)/i;

export interface Filter {
  key: string;
  label: string;
  opsi?: { value: string; label: string }[];
}

type Baris = Record<string, unknown>;

const PER_HALAMAN = 8;

function teks(v: unknown) {
  if (v === null || v === undefined) return "-";
  if (typeof v === "boolean") return v ? "Aktif" : "Nonaktif";
  return String(v);
}

export function CrudManager({
  table,
  kolom,
  fields,
  filter = [],
  rows,
  readOnly = false,
  defaults = {},
  labelMap = {},
  catatan,
}: {
  table: string;
  kolom: Kolom[];
  fields: Field[];
  filter?: Filter[];
  rows: Baris[];
  readOnly?: boolean;
  defaults?: Record<string, string>;
  /** key kolom -> peta id ke label (untuk kolom relasi) */
  labelMap?: Record<string, Record<string, string>>;
  catatan?: string;
}) {
  const router = useRouter();
  const [cari, setCari] = useState("");
  const cariTunda = useDeferredValue(cari);
  const [nilaiFilter, setNilaiFilter] = useState<Record<string, string>>({});
  const [halaman, setHalaman] = useState(1);
  const [terpilih, setTerpilih] = useState<Set<string>>(new Set());
  const [modal, setModal] = useState<Baris | null>(null);
  const [konfirmasi, setKonfirmasi] = useState<string[] | null>(null);
  const [pending, start] = useTransition();
  const cariRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function tekan(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setKonfirmasi(null);
        if (!pending) setModal(null);
      }
    }
    function pintas(e: KeyboardEvent) {
      const t = e.target as HTMLElement | null;
      const sedangKetik = t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName);
      if (e.key === "/" && !sedangKetik) {
        e.preventDefault();
        cariRef.current?.focus();
      }
    }
    window.addEventListener("keydown", tekan);
    window.addEventListener("keydown", pintas);
    return () => {
      window.removeEventListener("keydown", tekan);
      window.removeEventListener("keydown", pintas);
    };
  }, [pending]);

  const hasil = useMemo(() => {
    const q = cariTunda.trim().toLowerCase();
    return rows.filter((r) => {
      if (q && !kolom.some((k) => teks(r[k.key]).toLowerCase().includes(q))) return false;
      for (const f of filter) {
        const v = nilaiFilter[f.key];
        if (!v) continue;
        if (f.key.endsWith("_dari")) {
          if (String(r.tanggal ?? "") < v) return false;
        } else if (f.key.endsWith("_sampai")) {
          if (String(r.tanggal ?? "") > v) return false;
        } else if (teks(r[f.key]) !== v) {
          return false;
        }
      }
      return true;
    });
  }, [rows, cariTunda, nilaiFilter, filter, kolom]);

  const totalHalaman = Math.max(Math.ceil(hasil.length / PER_HALAMAN), 1);
  const hal = Math.min(halaman, totalHalaman);
  const tampil = hasil.slice((hal - 1) * PER_HALAMAN, hal * PER_HALAMAN);
  const semuaTerpilih = tampil.length > 0 && tampil.every((r) => terpilih.has(String(r.id)));

  function toggle(id: string) {
    setTerpilih((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }

  function toggleSemua() {
    setTerpilih((s) => {
      const n = new Set(s);
      if (semuaTerpilih) tampil.forEach((r) => n.delete(String(r.id)));
      else tampil.forEach((r) => n.add(String(r.id)));
      return n;
    });
  }

  const filterAktif = cari.trim() !== "" || Object.values(nilaiFilter).some((v) => v !== "");
  function resetFilter() {
    setCari("");
    setNilaiFilter({});
    setHalaman(1);
  }

  async function exportExcel() {
    const XLSX = await import("xlsx");
    const data = hasil.map((r) => {
      const o: Record<string, string> = {};
      for (const k of kolom) o[k.label] = teks(r[k.key]);
      return o;
    });
    const ws = XLSX.utils.json_to_sheet(data, { header: kolom.map((k) => k.label) });
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, table.slice(0, 28) || "Data");
    XLSX.writeFile(wb, table + ".xlsx");
  }

  function simpan(fd: FormData) {
    start(async () => {
      try {
        await simpanRow(table, fd);
        toast(modal?.id ? "Perubahan tersimpan" : "Data baru tersimpan");
        setModal(null);
        setTerpilih(new Set());
        router.refresh();
      } catch (e) {
        toast(e instanceof Error ? e.message : "Gagal menyimpan", "gagal");
      }
    });
  }

  function hapus(ids: string[]) {
    if (ids.length === 0) return;
    setKonfirmasi(ids);
  }

  function jalankanHapus() {
    const ids = konfirmasi ?? [];
    start(async () => {
      try {
        if (ids.length === 1) await hapusRow(table, ids[0]);
        else await hapusBanyak(table, ids);
        toast(ids.length === 1 ? "Data dihapus" : ids.length + " data dihapus");
        setKonfirmasi(null);
        setTerpilih(new Set());
        router.refresh();
      } catch (e) {
        toast(e instanceof Error ? e.message : "Gagal menghapus", "gagal");
      }
    });
  }

  return (
    <div className="rounded-xl border border-line bg-surface shadow-sm">
      {/* toolbar */}
      <div className="no-print flex flex-wrap items-center gap-2 border-b border-line p-3">
        <div className="relative min-w-48 flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input
            ref={cariRef}
            value={cari}
            onChange={(e) => {
              setCari(e.target.value);
              setHalaman(1);
            }}
            placeholder="Cari data... (tekan / untuk fokus)"
            className="h-9 w-full rounded-lg border border-line bg-slate-50 pl-8 pr-3 text-sm text-slate-700 focus:border-brand focus:bg-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/20"
          />
        </div>

        {filter.map((f) => {
          if (f.opsi) {
            return (
              <select
                key={f.key}
                value={nilaiFilter[f.key] ?? ""}
                onChange={(e) => {
                  setNilaiFilter((n) => ({ ...n, [f.key]: e.target.value }));
                  setHalaman(1);
                }}
                aria-label={f.label}
                className="h-9 rounded-lg border border-line bg-slate-50 px-2.5 text-xs font-medium text-slate-700 focus:outline-none"
              >
                <option value="">{f.label}: semua</option>
                {f.opsi.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            );
          }
          const date = f.key.endsWith("_dari") || f.key.endsWith("_sampai");
          return (
            <input
              key={f.key}
              type={date ? "date" : "text"}
              value={nilaiFilter[f.key] ?? ""}
              onChange={(e) => {
                setNilaiFilter((n) => ({ ...n, [f.key]: e.target.value }));
                setHalaman(1);
              }}
              aria-label={f.label}
              className="h-9 rounded-lg border border-line bg-slate-50 px-2.5 text-xs text-slate-700 focus:outline-none"
            />
          );
        })}

        {filterAktif && (
          <button
            onClick={resetFilter}
            className="flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-brand hover:bg-blue-50"
          >
            <X className="size-3.5" /> Reset filter
          </button>
        )}

        <div className="ml-auto flex items-center gap-2">
          <button
            onClick={exportExcel}
            className="flex h-9 items-center gap-1.5 rounded-lg border border-line px-3 text-xs font-medium text-slate-600 hover:bg-slate-50"
          >
            <Download className="size-3.5" /> Export Excel
          </button>
          <button
            onClick={() => window.print()}
            className="flex h-9 items-center gap-1.5 rounded-lg border border-line px-3 text-xs font-medium text-slate-600 hover:bg-slate-50"
          >
            <Printer className="size-3.5" /> Cetak
          </button>
          {!readOnly && (
            <button
              onClick={() => setModal({ ...defaults })}
              className="flex h-9 items-center gap-1.5 rounded-lg bg-accent-strong px-3.5 text-xs font-semibold text-white shadow-sm hover:bg-accent-deeper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-strong/40"
            >
              <Plus className="size-4" /> Tambah
            </button>
          )}
        </div>
      </div>

      {catatan && (
        <p className="border-b border-slate-100 bg-amber-50 px-4 py-2 text-xs text-amber-800">{catatan}</p>
      )}

      {/* daftar kartu mobile */}
      <ul className="no-print space-y-2 p-3 md:hidden">
        {pending && tampil.length === 0 && (
          <li className="space-y-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-16 animate-pulse rounded-xl bg-slate-100" />
            ))}
          </li>
        )}
        {!pending && tampil.length === 0 && (
          <li className="rounded-xl border border-line p-6 text-center">
            <p className="text-sm font-medium text-slate-700">
              {cariTunda.trim() || Object.values(nilaiFilter).some(Boolean)
                ? "Tidak ada data yang cocok dengan filter."
                : "Belum ada data."}
            </p>
            {!readOnly && !(cariTunda.trim() || Object.values(nilaiFilter).some(Boolean)) && (
              <button
                onClick={() => setModal({ ...defaults })}
                className="mt-3 inline-flex h-10 items-center gap-1.5 rounded-lg bg-accent-strong px-4 text-sm font-semibold text-white"
              >
                <Plus className="size-4" /> Tambah data pertama
              </button>
            )}
          </li>
        )}
        {tampil.map((r) => {
          const id = String(r.id);
          const utama = kolom[0];
          const sisa = kolom.slice(1);
          return (
            <li key={id} className="rounded-xl border border-line bg-surface p-3 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900">
                    {teks(r[utama.key])}
                  </p>
                  {utama.sub && (
                    <p className="truncate text-[11px] text-ink-muted">{teks(r[utama.sub])}</p>
                  )}
                </div>
                {!readOnly && (
                  <div className="flex shrink-0 gap-1">
                    <button
                      onClick={() => setModal(r)}
                      aria-label="Ubah"
                      className="inline-flex size-9 items-center justify-center rounded-lg border border-line text-slate-500 hover:bg-blue-50 hover:text-blue-700"
                    >
                      <Pencil className="size-4" />
                    </button>
                    <button
                      onClick={() => hapus([id])}
                      aria-label="Hapus"
                      className="inline-flex size-9 items-center justify-center rounded-lg border border-line text-slate-500 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                )}
              </div>
              <dl className="mt-2 space-y-1">
                {sisa.map((k) => {
                  const v = r[k.key];
                  const t =
                    k.format === "rupiah" && typeof v === "number"
                      ? rupiah(v)
                      : k.format === "badge"
                        ? teks(v)
                        : (labelMap[k.key]?.[String(v)] ?? teks(v));
                  return (
                    <div key={k.key} className="flex items-start justify-between gap-3 text-xs">
                      <dt className="shrink-0 text-ink-muted">{k.label}</dt>
                      <dd
                        className={
                          "min-w-0 text-right " +
                          (k.format === "rupiah"
                            ? "angka tabular-nums font-medium text-slate-900"
                            : "text-slate-700")
                        }
                      >
                        {t}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </li>
          );
        })}
      </ul>

      {/* tabel (desktop + cetak) */}
      <div className="area-cetak hidden max-h-[65vh] overflow-auto md:block print:block">
        <table className="w-full text-sm">
          <thead className="sticky top-0 z-10 bg-slate-50 text-left text-xs uppercase tracking-wide text-ink-muted shadow-[inset_0_-1px_0_0_var(--color-line)]">
            <tr>
              {!readOnly && (
                <th className="w-10 px-3 py-2.5">
                  <input
                    type="checkbox"
                    checked={semuaTerpilih}
                    onChange={toggleSemua}
                    aria-label="Pilih semua baris"
                    className="size-4 accent-blue-600"
                  />
                </th>
              )}
              {kolom.map((k) => (
                <th key={k.key} className="px-3 py-3 font-semibold">
                  {k.label}
                </th>
              ))}
              {!readOnly && <th className="px-3 py-3 text-right font-semibold">Aksi</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {pending && tampil.length > 0 && (
              <tr>
                <td colSpan={kolom.length + 2} className="px-3 py-2">
                  <div className="h-1.5 w-full animate-pulse rounded bg-slate-200" />
                </td>
              </tr>
            )}
            {tampil.length === 0 && (
              <tr>
                <td colSpan={kolom.length + 2} className="px-3 py-10 text-center">
                  <p className="text-sm font-medium text-slate-700">
                    {filterAktif ? "Tidak ada data yang cocok dengan filter." : "Belum ada data."}
                  </p>
                  <p className="mt-1 text-xs text-ink-muted">
                    {filterAktif
                      ? "Coba ubah kata kunci atau reset filter."
                      : "Tambahkan data pertama supaya tabel ini terisi."}
                  </p>
                  <div className="mt-3 flex justify-center gap-2">
                    {filterAktif ? (
                      <button onClick={resetFilter} className="h-9 rounded-lg border border-line px-3 text-xs font-medium text-slate-600 hover:bg-slate-50">
                        Reset filter
                      </button>
                    ) : (
                      !readOnly && (
                        <button onClick={() => setModal({ ...defaults })} className="h-9 rounded-lg bg-accent-strong px-3.5 text-xs font-semibold text-white hover:bg-accent-deeper">
                          Tambah data pertama
                        </button>
                      )
                    )}
                  </div>
                </td>
              </tr>
            )}
            {tampil.map((r) => {
              const id = String(r.id);
              const pilih = terpilih.has(id);
              return (
                <tr key={id} className={pilih ? "bg-blue-50/60" : "hover:bg-slate-50"}>
                  {!readOnly && (
                    <td className="px-3 py-3">
                      <input
                        type="checkbox"
                        checked={pilih}
                        onChange={() => toggle(id)}
                        aria-label={"Pilih " + teks(r.nama ?? r.kode ?? id)}
                        className="size-4 accent-blue-600"
                      />
                    </td>
                  )}
                  {kolom.map((k) => {
                    const v = r[k.key];
                    if (k.format === "rupiah") {
                      return (
                        <td key={k.key} className="angka px-3 py-3 text-right text-sm tabular-nums text-slate-800">
                          {typeof v === "number" ? rupiah(v) : teks(v)}
                        </td>
                      );
                    }
                    if (k.format === "badge") {
                      const aktif = v === true || v === "aktif" || v === "Aktif";
                      return (
                        <td key={k.key} className="px-3 py-3">
                          <span
                            className={
                              "inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium " +
                              (aktif ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600")
                            }
                          >
                            {teks(v)}
                          </span>
                        </td>
                      );
                    }
                    const t = labelMap[k.key]?.[String(v)] ?? teks(v);
                    const sub = k.sub ? teks(r[k.sub]) : "";
                    return (
                      <td key={k.key} className="h-row max-w-64 px-3 py-3 text-slate-700" title={t}>
                        <span className="block truncate">
                          {k.key === "nama" ? <span className="font-medium text-slate-900">{t}</span> : t}
                        </span>
                        {sub && <span className="block truncate text-[11px] text-ink-muted">{sub}</span>}
                      </td>
                    );
                  })}
                  {!readOnly && (
                    <td className="whitespace-nowrap px-3 py-3 text-right">
                      <button
                        onClick={() => setModal(r)}
                        aria-label="Ubah"
                        className="inline-flex size-8 items-center justify-center rounded-md text-slate-500 hover:bg-blue-50 hover:text-blue-700"
                      >
                        <Pencil className="size-4" />
                      </button>
                      <button
                        onClick={() => hapus([id])}
                        aria-label="Hapus"
                        className="inline-flex size-8 items-center justify-center rounded-md text-slate-500 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* footer: aksi massal + paginasi */}
      <div className="no-print flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-3 text-xs text-ink-muted">
        <div className="flex items-center gap-3">
          <span>
            {hasil.length === 0
              ? "0 data"
              : (hal - 1) * PER_HALAMAN + 1 + "-" + Math.min(hal * PER_HALAMAN, hasil.length) + " dari " + hasil.length + " data"}
          </span>
          {!readOnly && terpilih.size > 0 && (
            <button
              onClick={() => hapus([...terpilih])}
              disabled={pending}
              className="flex items-center gap-1 rounded-md bg-red-50 px-2 py-1 font-medium text-red-700 hover:bg-red-100"
            >
              <Trash2 className="size-3.5" /> Hapus terpilih ({terpilih.size})
            </button>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setHalaman((h) => Math.max(h - 1, 1))}
            disabled={hal <= 1}
            aria-label="Sebelumnya"
            className="inline-flex size-8 items-center justify-center rounded-md border border-line disabled:opacity-40"
          >
            <ChevronLeft className="size-4" />
          </button>
          <span className="angka tabular-nums">
            {hal} / {totalHalaman}
          </span>
          <button
            onClick={() => setHalaman((h) => Math.min(h + 1, totalHalaman))}
            disabled={hal >= totalHalaman}
            aria-label="Berikutnya"
            className="inline-flex size-8 items-center justify-center rounded-md border border-line disabled:opacity-40"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
      </div>

      {/* dialog konfirmasi hapus */}
      {konfirmasi && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-sm rounded-xl bg-surface p-5 shadow-xl">
            <h3 className="text-sm font-semibold text-slate-900">
              {konfirmasi.length === 1 ? "Hapus data ini?" : "Hapus " + konfirmasi.length + " data terpilih?"}
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Data yang dihapus tidak bisa dikembalikan dari halaman ini.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                onClick={() => setKonfirmasi(null)}
                className="h-9 rounded-lg border border-line px-3 text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                onClick={jalankanHapus}
                disabled={pending}
                className="h-9 rounded-lg bg-accent-strong px-4 text-xs font-semibold text-white hover:bg-accent-deeper disabled:opacity-60"
              >
                {pending ? "Menghapus..." : "Hapus"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* modal form */}
      {!readOnly && (
        <button
          type="button"
          onClick={() => setModal({ ...defaults })}
          aria-label="Tambah data"
          className="no-print fixed bottom-20 right-4 z-30 flex h-14 items-center gap-2 rounded-full bg-accent-strong px-5 text-sm font-semibold text-white shadow-lg hover:bg-accent-deeper md:hidden"
        >
          <Plus className="size-5" /> Tambah
        </button>
      )}

      {modal !== null && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg overflow-hidden rounded-xl bg-surface shadow-xl">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <h3 className="text-sm font-semibold text-slate-900">
                {modal.id ? "Ubah Data" : "Tambah Data"}
              </h3>
              <button
                onClick={() => setModal(null)}
                aria-label="Tutup form"
                className="inline-flex size-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100"
              >
                <X className="size-4" />
              </button>
            </div>
            <form action={simpan} className="max-h-[70vh] space-y-3 overflow-y-auto p-4">
              {modal.id ? <input type="hidden" name="id" value={String(modal.id)} /> : null}
              {fields.map((f) => {
                const v = modal[f.key];
                if (f.jenis === "checkbox") {
                  return (
                    <label key={f.key} className="flex items-center gap-2 text-sm text-slate-700">
                      <input
                        type="checkbox"
                        name={f.key}
                        defaultChecked={v === undefined ? true : Boolean(v)}
                        className="size-4 accent-blue-600"
                      />
                      {f.label}
                    </label>
                  );
                }
                const isi = v === null || v === undefined ? "" : String(v);
                const rupiah = f.jenis === "number" && POLA_RUPIAH.test(f.key);
                return (
                  <div key={f.key} className="space-y-1">
                    <label htmlFor={"f-" + f.key} className="text-xs font-medium text-slate-600">
                      {f.label}
                      {f.wajib ? <span className="text-accent-strong"> *</span> : ""}
                    </label>
                    {f.jenis === "textarea" ? (
                      <textarea
                        id={"f-" + f.key}
                        name={f.key}
                        defaultValue={isi}
                        rows={2}
                        required={f.wajib}
                        className="w-full rounded-lg border border-line px-3 py-2 text-sm focus:border-blue-400 focus:outline-none"
                      />
                    ) : f.jenis === "select" ? (
                      <select
                        id={"f-" + f.key}
                        name={f.key}
                        defaultValue={isi}
                        required={f.wajib}
                        className="h-9 w-full rounded-lg border border-line bg-surface px-2.5 text-sm focus:border-blue-400 focus:outline-none"
                      >
                        <option value="">- pilih -</option>
                        {(f.opsi ?? []).map((o) => (
                          <option key={o.value} value={o.value}>
                            {o.label}
                          </option>
                        ))}
                      </select>
                    ) : rupiah ? (
                      <CurrencyInput id={"f-" + f.key} name={f.key} nilai={isi} wajib={f.wajib} />
                    ) : (
                      <input
                        id={"f-" + f.key}
                        name={f.key}
                        type={f.jenis === "number" ? "number" : f.jenis === "date" ? "date" : "text"}
                        defaultValue={isi}
                        required={f.wajib}
                        min={f.jenis === "number" ? 0 : undefined}
                        className="h-9 w-full rounded-lg border border-line px-3 text-sm focus:border-brand focus:outline-none"
                      />
                    )}
                    {f.bantuan && <p className="text-[11px] text-ink-muted">{f.bantuan}</p>}
                  </div>
                );
              })}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModal(null)}
                  className="h-9 rounded-lg border border-line px-3 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={pending}
                  className="h-9 rounded-lg bg-accent-strong px-4 text-xs font-semibold text-white hover:bg-accent-deeper disabled:opacity-60"
                >
                  {pending ? "Menyimpan..." : "Simpan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

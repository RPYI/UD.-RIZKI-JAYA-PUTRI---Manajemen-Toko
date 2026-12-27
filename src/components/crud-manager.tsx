"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, Download, Pencil, Plus, Printer, Search, Trash2, X } from "lucide-react";
import { hapusBanyak, hapusRow, simpanRow } from "@/lib/actions/crud";
import { rupiah } from "@/lib/utils";
import { toast } from "@/components/toast";

export interface Kolom {
  key: string;
  label: string;
  format?: "rupiah" | "badge" | "teks";
}

export interface Field {
  key: string;
  label: string;
  jenis: "text" | "number" | "textarea" | "select" | "checkbox" | "date";
  wajib?: boolean;
  opsi?: { value: string; label: string }[];
}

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
  const [nilaiFilter, setNilaiFilter] = useState<Record<string, string>>({});
  const [halaman, setHalaman] = useState(1);
  const [terpilih, setTerpilih] = useState<Set<string>>(new Set());
  const [modal, setModal] = useState<Baris | null>(null);
  const [konfirmasi, setKonfirmasi] = useState<string[] | null>(null);
  const [pending, start] = useTransition();

  const hasil = useMemo(() => {
    const q = cari.trim().toLowerCase();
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
  }, [rows, cari, nilaiFilter, filter, kolom]);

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

  function exportCsv() {
    const kepala = kolom.map((k) => '"' + k.label.replace(/"/g, '""') + '"').join(",");
    const isi = hasil.map((r) =>
      kolom
        .map((k) => '"' + teks(r[k.key]).replace(/"/g, '""') + '"')
        .join(","),
    );
    const blob = new Blob([[kepala, ...isi].join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = table + ".csv";
    a.click();
    URL.revokeObjectURL(url);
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
    <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
      {/* toolbar */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 p-3">
        <div className="relative min-w-48 flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input
            value={cari}
            onChange={(e) => {
              setCari(e.target.value);
              setHalaman(1);
            }}
            placeholder="Cari data..."
            className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 text-sm text-slate-700 focus:border-blue-400 focus:bg-white focus:outline-none"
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
                className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-700 focus:outline-none"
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
              className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-700 focus:outline-none"
            />
          );
        })}

        <div className="ml-auto flex items-center gap-2">
          <button
            onClick={exportCsv}
            className="flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-600 hover:bg-slate-50"
          >
            <Download className="size-3.5" /> Export CSV
          </button>
          <button
            onClick={() => window.print()}
            className="flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-600 hover:bg-slate-50"
          >
            <Printer className="size-3.5" /> Cetak
          </button>
          {!readOnly && (
            <button
              onClick={() => setModal({ ...defaults })}
              className="flex h-9 items-center gap-1.5 rounded-lg bg-red-600 px-3.5 text-xs font-semibold text-white shadow-sm hover:bg-red-700"
            >
              <Plus className="size-4" /> Tambah
            </button>
          )}
        </div>
      </div>

      {catatan && (
        <p className="border-b border-slate-100 bg-amber-50 px-4 py-2 text-xs text-amber-800">{catatan}</p>
      )}

      {/* tabel */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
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
                <th key={k.key} className="px-3 py-2.5 font-semibold">
                  {k.label}
                </th>
              ))}
              {!readOnly && <th className="px-3 py-2.5 text-right font-semibold">Aksi</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {tampil.length === 0 && (
              <tr>
                <td colSpan={kolom.length + 2} className="px-3 py-8 text-center text-sm text-slate-500">
                  Belum ada data.
                </td>
              </tr>
            )}
            {tampil.map((r) => {
              const id = String(r.id);
              const pilih = terpilih.has(id);
              return (
                <tr key={id} className={pilih ? "bg-blue-50/60" : "hover:bg-slate-50"}>
                  {!readOnly && (
                    <td className="px-3 py-2.5">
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
                        <td key={k.key} className="angka px-3 py-2.5 tabular-nums text-slate-800">
                          {typeof v === "number" ? rupiah(v) : teks(v)}
                        </td>
                      );
                    }
                    if (k.format === "badge") {
                      const aktif = v === true || v === "aktif" || v === "Aktif";
                      return (
                        <td key={k.key} className="px-3 py-2.5">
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
                    return (
                      <td key={k.key} className="max-w-64 truncate px-3 py-2.5 text-slate-700" title={t}>
                        {k.key === "nama" ? <span className="font-medium text-slate-900">{t}</span> : t}
                      </td>
                    );
                  })}
                  {!readOnly && (
                    <td className="whitespace-nowrap px-3 py-2.5 text-right">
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
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-4 py-3 text-xs text-slate-500">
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
            className="inline-flex size-8 items-center justify-center rounded-md border border-slate-200 disabled:opacity-40"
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
            className="inline-flex size-8 items-center justify-center rounded-md border border-slate-200 disabled:opacity-40"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
      </div>

      {/* dialog konfirmasi hapus */}
      {konfirmasi && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-sm rounded-xl bg-white p-5 shadow-xl">
            <h3 className="text-sm font-semibold text-slate-900">
              {konfirmasi.length === 1 ? "Hapus data ini?" : "Hapus " + konfirmasi.length + " data terpilih?"}
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Data yang dihapus tidak bisa dikembalikan dari halaman ini.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                onClick={() => setKonfirmasi(null)}
                className="h-9 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                onClick={jalankanHapus}
                disabled={pending}
                className="h-9 rounded-lg bg-red-600 px-4 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {pending ? "Menghapus..." : "Hapus"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* modal form */}
      {modal !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg overflow-hidden rounded-xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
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
                return (
                  <div key={f.key} className="space-y-1">
                    <label htmlFor={"f-" + f.key} className="text-xs font-medium text-slate-600">
                      {f.label}
                      {f.wajib ? " *" : ""}
                    </label>
                    {f.jenis === "textarea" ? (
                      <textarea
                        id={"f-" + f.key}
                        name={f.key}
                        defaultValue={isi}
                        rows={2}
                        required={f.wajib}
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-400 focus:outline-none"
                      />
                    ) : f.jenis === "select" ? (
                      <select
                        id={"f-" + f.key}
                        name={f.key}
                        defaultValue={isi}
                        required={f.wajib}
                        className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm focus:border-blue-400 focus:outline-none"
                      >
                        <option value="">- pilih -</option>
                        {(f.opsi ?? []).map((o) => (
                          <option key={o.value} value={o.value}>
                            {o.label}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        id={"f-" + f.key}
                        name={f.key}
                        type={f.jenis === "number" ? "number" : f.jenis === "date" ? "date" : "text"}
                        defaultValue={isi}
                        required={f.wajib}
                        className="h-9 w-full rounded-lg border border-slate-200 px-3 text-sm focus:border-blue-400 focus:outline-none"
                      />
                    )}
                  </div>
                );
              })}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModal(null)}
                  className="h-9 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={pending}
                  className="h-9 rounded-lg bg-red-600 px-4 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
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

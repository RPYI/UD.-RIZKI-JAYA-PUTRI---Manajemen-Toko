"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Download, RotateCcw, Upload } from "lucide-react";
import { eksporCsv, eksporSemua, imporBackup, resetSeed } from "@/lib/actions/pengaturan";
import { toast } from "@/components/toast";
import { TABLES, type TableName } from "@/lib/types";

function unduh(nama: string, isi: string, tipe: string) {
  const url = URL.createObjectURL(new Blob([isi], { type: tipe }));
  const a = document.createElement("a");
  a.href = url;
  a.download = nama;
  a.click();
  URL.revokeObjectURL(url);
}

/** Backup JSON/CSV, import backup, dan reset seed (mode local). */
export function BackupPanel() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [tabel, setTabel] = useState<TableName>("produk");
  const [konfirmasiReset, setKonfirmasiReset] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const stempel = new Date().toISOString().slice(0, 10);

  function backupJson() {
    start(async () => {
      try {
        unduh("backup-ud-rizki-jaya-putri-" + stempel + ".json", await eksporSemua(), "application/json");
        toast("Backup JSON diunduh");
      } catch (e) {
        toast(e instanceof Error ? e.message : "Gagal membuat backup", "gagal");
      }
    });
  }

  function csv() {
    start(async () => {
      try {
        unduh("ud-rizki-jaya-putri-" + tabel + "-" + stempel + ".csv", "\ufeff" + (await eksporCsv(tabel)), "text/csv;charset=utf-8");
        toast("CSV " + tabel + " diunduh");
      } catch (e) {
        toast(e instanceof Error ? e.message : "Gagal export CSV", "gagal");
      }
    });
  }

  function impor(file: File) {
    start(async () => {
      try {
        await imporBackup(await file.text());
        toast("Backup dipulihkan");
        router.refresh();
      } catch (e) {
        toast(e instanceof Error ? e.message : "Gagal import backup", "gagal");
      }
    });
  }

  function reset() {
    start(async () => {
      try {
        await resetSeed();
        toast("Data dikembalikan ke seed awal");
        setKonfirmasiReset(false);
        router.refresh();
      } catch (e) {
        toast(e instanceof Error ? e.message : "Gagal reset seed", "gagal");
      }
    });
  }

  const kelas = "h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700";

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <h2 className="mb-1 text-sm font-semibold text-slate-800">Backup & Data</h2>
      <p className="mb-3 text-xs text-slate-500">Export JSON semua tabel, export CSV per tabel, import backup, atau reset ke seed awal.</p>
      <div className="flex flex-wrap items-center gap-2">
        <button onClick={backupJson} disabled={pending} className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
          <Download className="size-3.5" /> Backup JSON
        </button>
        <select className={kelas} value={tabel} onChange={(e) => setTabel(e.target.value as TableName)} aria-label="Tabel CSV">
          {TABLES.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
        <button onClick={csv} disabled={pending} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
          <Download className="size-3.5" /> Export CSV
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) impor(f);
            e.target.value = "";
          }}
        />
        <button onClick={() => fileRef.current?.click()} disabled={pending} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
          <Upload className="size-3.5" /> Import Backup
        </button>
        <button onClick={() => setKonfirmasiReset(true)} disabled={pending} className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50">
          <RotateCcw className="size-3.5" /> Reset Seed
        </button>
      </div>

      {konfirmasiReset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-sm rounded-xl bg-white p-5 shadow-xl">
            <h2 className="text-base font-semibold text-slate-800">Reset ke data seed?</h2>
            <p className="mt-1 text-sm text-slate-600">Semua data transaksi, master, dan pengaturan akan diganti data contoh awal.</p>
            <div className="mt-5 flex justify-end gap-2">
              <button onClick={() => setKonfirmasiReset(false)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50">
                Batal
              </button>
              <button onClick={reset} disabled={pending} className="rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50">
                Reset Sekarang
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

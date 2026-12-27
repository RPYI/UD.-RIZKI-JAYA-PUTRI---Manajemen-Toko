"use client";

import { useActionState } from "react";
import Link from "next/link";
import { AlertCircle, Save } from "lucide-react";
import { simpanBiaya, type FormState } from "@/lib/actions/biaya";

export interface Opsi {
  value: string;
  label: string;
}

export function BiayaForm({
  id,
  awal,
  cabang,
  kategori,
}: {
  id?: string;
  awal?: { tanggal: string; cabang_id: string; kategori_biaya_id: string; jumlah: number; keterangan: string };
  cabang: Opsi[];
  kategori: Opsi[];
}) {
  const [state, aksi, pending] = useActionState(simpanBiaya, { error: "" } as FormState);
  const a = awal ?? {
    tanggal: new Date().toLocaleDateString("en-CA"),
    cabang_id: cabang[0]?.value ?? "",
    kategori_biaya_id: kategori[0]?.value ?? "",
    jumlah: 0,
    keterangan: "",
  };

  const kelasInput =
    "h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm text-slate-800 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100";

  return (
    <form action={aksi} className="max-w-2xl space-y-4 rounded-xl border border-line bg-surface p-5 shadow-sm">
      {id ? <input type="hidden" name="id" value={id} /> : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1">
          <label htmlFor="cabang_id" className="text-xs font-medium text-slate-600">
            Cabang *
          </label>
          <select id="cabang_id" name="cabang_id" defaultValue={a.cabang_id} required className={kelasInput}>
            {cabang.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label htmlFor="kategori_biaya_id" className="text-xs font-medium text-slate-600">
            Kategori Biaya *
          </label>
          <select
            id="kategori_biaya_id"
            name="kategori_biaya_id"
            defaultValue={a.kategori_biaya_id}
            required
            className={kelasInput}
          >
            {kategori.map((k) => (
              <option key={k.value} value={k.value}>
                {k.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label htmlFor="jumlah" className="text-xs font-medium text-slate-600">
            Jumlah (Rp) *
          </label>
          <div className="relative">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs text-ink-muted">
              Rp
            </span>
            <input
              id="jumlah"
              name="jumlah"
              type="number"
              min={1}
              step={1}
              defaultValue={a.jumlah > 0 ? a.jumlah : ""}
              required
              placeholder="15000"
              className={kelasInput + " angka pl-9 tabular-nums"}
            />
          </div>
        </div>

        <div className="space-y-1">
          <label htmlFor="tanggal" className="text-xs font-medium text-slate-600">
            Tanggal *
          </label>
          <input id="tanggal" name="tanggal" type="date" defaultValue={a.tanggal} required className={kelasInput} />
        </div>
      </div>

      <div className="space-y-1">
        <label htmlFor="keterangan" className="text-xs font-medium text-slate-600">
          Catatan
        </label>
        <textarea
          id="keterangan"
          name="keterangan"
          rows={3}
          defaultValue={a.keterangan}
          placeholder="Contoh: token listrik toko pusat"
          className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-slate-800 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100"
        />
      </div>

      {state.error ? (
        <p className="flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
          <AlertCircle className="size-4" /> {state.error}
        </p>
      ) : null}

      <div className="flex items-center gap-2">
        <button
          type="submit"
          disabled={pending}
          className="flex h-10 items-center gap-2 rounded-lg bg-red-600 px-4 text-sm font-semibold text-white shadow-sm hover:bg-red-700 disabled:opacity-60"
        >
          <Save className="size-4" /> {pending ? "Menyimpan..." : "Simpan Biaya"}
        </button>
        <Link
          href="/admin/expenses"
          className="flex h-10 items-center rounded-lg border border-line px-4 text-sm font-medium text-slate-600 hover:bg-slate-50"
        >
          Batal
        </Link>
      </div>
    </form>
  );
}

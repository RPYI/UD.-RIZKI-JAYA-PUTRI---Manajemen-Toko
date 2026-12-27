"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Save } from "lucide-react";
import { simpanDokumen, type JenisDokumen } from "@/lib/actions/dokumen";
import { toast } from "@/components/toast";
import type { Opsi } from "@/components/form-dokumen";

/** Form satu record: saldo awal hutang (supplier) atau saldo awal piutang (pelanggan). */
export function FormSederhana({
  jenis,
  labelPihak,
  pihak,
}: {
  jenis: "saldo-awal-hutang" | "saldo-awal-piutang";
  labelPihak: string;
  pihak: Opsi[];
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [pihakId, setPihakId] = useState(pihak[0]?.value ?? "");
  const [tanggal, setTanggal] = useState(new Date().toLocaleDateString("en-CA"));
  const [jumlah, setJumlah] = useState("");
  const [jatuhTempo, setJatuhTempo] = useState("");
  const [catatan, setCatatan] = useState("");
  const kelas = "h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 focus:outline-none";

  function simpan() {
    start(async () => {
      try {
        await simpanDokumen(jenis as JenisDokumen, {
          tanggal,
          jumlah: Number(jumlah) || 0,
          jatuh_tempo: jatuhTempo || null,
          catatan: catatan || null,
          ...(jenis === "saldo-awal-hutang" ? { supplier_id: pihakId } : { pelanggan_id: pihakId }),
        });
        toast("Saldo awal tersimpan");
        setJumlah("");
        setCatatan("");
        router.refresh();
      } catch (e) {
        toast(e instanceof Error ? e.message : "Gagal menyimpan", "gagal");
      }
    });
  }

  return (
    <div className="max-w-2xl space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-1">
          <span className="text-xs font-medium text-slate-600">{labelPihak} *</span>
          <select value={pihakId} onChange={(e) => setPihakId(e.target.value)} className={kelas}>
            {pihak.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1">
          <span className="text-xs font-medium text-slate-600">Tanggal *</span>
          <input type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} className={kelas} />
        </label>
        <label className="space-y-1">
          <span className="text-xs font-medium text-slate-600">Jumlah (Rp) *</span>
          <input
            type="number"
            min={1}
            value={jumlah}
            onChange={(e) => setJumlah(e.target.value)}
            placeholder="500000"
            className={kelas + " angka tabular-nums"}
          />
        </label>
        <label className="space-y-1">
          <span className="text-xs font-medium text-slate-600">Jatuh tempo</span>
          <input type="date" value={jatuhTempo} onChange={(e) => setJatuhTempo(e.target.value)} className={kelas} />
        </label>
      </div>
      <label className="block space-y-1">
        <span className="text-xs font-medium text-slate-600">Catatan</span>
        <input value={catatan} onChange={(e) => setCatatan(e.target.value)} className={kelas} />
      </label>
      <button
        type="button"
        onClick={simpan}
        disabled={pending}
        className="flex h-10 items-center gap-2 rounded-lg bg-red-600 px-4 text-sm font-semibold text-white shadow-sm hover:bg-red-700 disabled:opacity-60"
      >
        <Save className="size-4" /> {pending ? "Menyimpan..." : "Simpan Saldo Awal"}
      </button>
    </div>
  );
}

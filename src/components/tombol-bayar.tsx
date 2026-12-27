"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Wallet } from "lucide-react";
import { simpanDokumen } from "@/lib/actions/dokumen";
import { toast } from "@/components/toast";

const rp = new Intl.NumberFormat("id-ID");

/** Tombol + modal bayar cicilan/pelunasan hutang atau piutang. */
export function TombolBayar({
  jenis,
  id,
  sisa,
  label,
}: {
  jenis: "bayar-hutang" | "bayar-piutang";
  id: string;
  sisa: number;
  label: string;
}) {
  const router = useRouter();
  const [buka, setBuka] = useState(false);
  const [pending, start] = useTransition();
  const [tanggal, setTanggal] = useState(new Date().toLocaleDateString("en-CA"));
  const [jumlah, setJumlah] = useState(String(sisa));
  const [metode, setMetode] = useState("transfer");
  const [catatan, setCatatan] = useState("");
  const kelas = "h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-800 focus:outline-none";

  function bayar() {
    start(async () => {
      try {
        await simpanDokumen(jenis, {
          ...(jenis === "bayar-hutang" ? { hutang_id: id } : { piutang_id: id }),
          tanggal,
          jumlah: Number(jumlah) || 0,
          metode,
          catatan: catatan || null,
        });
        toast("Pembayaran tersimpan");
        setBuka(false);
        router.refresh();
      } catch (e) {
        toast(e instanceof Error ? e.message : "Gagal menyimpan", "gagal");
      }
    });
  }

  return (
    <>
      <button
        onClick={() => setBuka(true)}
        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
      >
        <Wallet className="size-3.5" /> Bayar
      </button>

      {buka && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-sm space-y-3 rounded-xl bg-white p-5 shadow-xl">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Bayar {label}</h3>
              <p className="mt-0.5 text-xs text-slate-500">Sisa tagihan Rp {rp.format(sisa)}</p>
            </div>
            <label className="block space-y-1">
              <span className="text-[11px] font-medium text-slate-500">Tanggal</span>
              <input type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} className={kelas} />
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] font-medium text-slate-500">Jumlah (Rp)</span>
              <input
                type="number"
                min={1}
                value={jumlah}
                onChange={(e) => setJumlah(e.target.value)}
                className={kelas + " angka tabular-nums"}
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] font-medium text-slate-500">Metode</span>
              <select value={metode} onChange={(e) => setMetode(e.target.value)} className={kelas}>
                <option value="tunai">Tunai</option>
                <option value="transfer">Transfer</option>
                <option value="qris">QRIS</option>
              </select>
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] font-medium text-slate-500">Catatan</span>
              <input value={catatan} onChange={(e) => setCatatan(e.target.value)} className={kelas} />
            </label>
            <div className="flex justify-end gap-2 pt-1">
              <button
                onClick={() => setBuka(false)}
                className="h-9 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                onClick={bayar}
                disabled={pending}
                className="h-9 rounded-lg bg-red-600 px-4 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {pending ? "Menyimpan..." : "Simpan Pembayaran"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

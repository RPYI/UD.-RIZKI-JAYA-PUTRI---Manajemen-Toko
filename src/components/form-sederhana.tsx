"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { RotateCcw, Save } from "lucide-react";
import { simpanDokumen, type JenisDokumen } from "@/lib/actions/dokumen";
import { toast } from "@/components/toast";
import type { Opsi } from "@/components/form-dokumen";

const KELAS =
  "h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm text-slate-800 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15";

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
  const idForm = "form-" + jenis;
  const inputPihak = useRef<HTMLSelectElement>(null);
  const [pihakId, setPihakId] = useState(pihak[0]?.value ?? "");
  const [tanggal, setTanggal] = useState(new Date().toLocaleDateString("en-CA"));
  const [jumlah, setJumlah] = useState("");
  const [jatuhTempo, setJatuhTempo] = useState("");
  const [catatan, setCatatan] = useState("");

  function reset() {
    setPihakId(pihak[0]?.value ?? "");
    setTanggal(new Date().toLocaleDateString("en-CA"));
    setJumlah("");
    setJatuhTempo("");
    setCatatan("");
    inputPihak.current?.focus();
  }

  function simpan() {
    if (!pihakId) return toast("Pilih " + labelPihak.toLowerCase() + " dulu", "gagal");
    if (Number(jumlah.replace(/[^0-9]/g, "")) <= 0) return toast("Jumlah harus lebih dari 0", "gagal");
    start(async () => {
      try {
        await simpanDokumen(jenis as JenisDokumen, {
          tanggal,
          jumlah: Number(jumlah.replace(/[^0-9]/g, "")) || 0,
          jatuh_tempo: jatuhTempo || null,
          catatan: catatan || null,
          ...(jenis === "saldo-awal-hutang" ? { supplier_id: pihakId } : { pelanggan_id: pihakId }),
        });
        toast("Saldo awal tersimpan");
        setJumlah("");
        setJatuhTempo("");
        setCatatan("");
        router.refresh();
      } catch (e) {
        toast(e instanceof Error ? e.message : "Gagal menyimpan", "gagal");
      }
    });
  }

  return (
    <form
      id={idForm}
      onSubmit={(e) => {
        e.preventDefault();
        simpan();
      }}
      className="space-y-4 rounded-xl border border-line bg-surface p-4 shadow-sm sm:p-5"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-1">
          <span className="text-xs font-medium text-slate-600">{labelPihak} *</span>
          <select
            ref={inputPihak}
            value={pihakId}
            onChange={(e) => setPihakId(e.target.value)}
            required
            className={KELAS}
          >
            <option value="">Pilih {labelPihak.toLowerCase()}</option>
            {pihak.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1">
          <span className="text-xs font-medium text-slate-600">Tanggal *</span>
          <input
            type="date"
            value={tanggal}
            onChange={(e) => setTanggal(e.target.value)}
            required
            className={KELAS}
          />
        </label>
        <label className="space-y-1">
          <span className="text-xs font-medium text-slate-600">Jumlah (Rp) *</span>
          <div className="relative">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs text-ink-muted">
              Rp
            </span>
            <input
              inputMode="numeric"
              value={jumlah}
              onChange={(e) =>
                setJumlah(
                  e.target.value
                    .replace(/[^0-9]/g, "")
                    .replace(/\B(?=(\d{3})+(?!\d))/g, "."),
                )
              }
              placeholder="500.000"
              required
              className={KELAS + " angka pl-9 text-right tabular-nums"}
            />
          </div>
        </label>
        <label className="space-y-1">
          <span className="text-xs font-medium text-slate-600">Jatuh tempo</span>
          <input
            type="date"
            value={jatuhTempo}
            onChange={(e) => setJatuhTempo(e.target.value)}
            className={KELAS}
          />
        </label>
      </div>
      <label className="block space-y-1">
        <span className="text-xs font-medium text-slate-600">Catatan</span>
        <input
          value={catatan}
          onChange={(e) => setCatatan(e.target.value)}
          placeholder="Opsional"
          className={KELAS}
        />
      </label>
      <div className="flex flex-wrap items-center gap-2 border-t border-line pt-4">
        <button
          type="submit"
          disabled={pending}
          className="flex h-10 items-center gap-2 rounded-lg bg-accent-strong px-4 text-sm font-semibold text-white shadow-sm hover:bg-accent-deeper disabled:opacity-60"
        >
          <Save className="size-4" /> {pending ? "Menyimpan..." : "Simpan Saldo Awal"}
        </button>
        <button
          type="button"
          onClick={reset}
          disabled={pending}
          className="flex h-10 items-center gap-2 rounded-lg border border-line bg-surface px-4 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-60"
        >
          <RotateCcw className="size-4" /> Reset
        </button>
      </div>
    </form>
  );
}

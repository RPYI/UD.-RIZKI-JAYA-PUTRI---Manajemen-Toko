"use client";

import { useMemo, useState } from "react";
import { RotateCcw, Search } from "lucide-react";
import { FormSederhana } from "@/components/form-sederhana";
import { LaporanTabel } from "@/components/laporan-tabel";
import type { Opsi } from "@/components/form-dokumen";

export interface BarisSaldoAwal {
  [kunci: string]: string | number | null;
  tanggal: string;
  pelanggan_id: string;
  pelanggan: string;
  jumlah: number;
  jatuh_tempo: string | null;
  catatan: string | null;
}

const KELAS =
  "h-9 rounded-lg border border-line bg-surface px-2.5 text-xs text-slate-700 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15";

/** Form + tabel saldo awal piutang dengan filter pelanggan/tanggal/pencarian. */
export function SaldoAwalPiutang({
  pihak,
  baris,
  readOnly,
}: {
  pihak: Opsi[];
  baris: BarisSaldoAwal[];
  readOnly: boolean;
}) {
  const [pelanggan, setPelanggan] = useState("");
  const [tanggal, setTanggal] = useState("");
  const [cari, setCari] = useState("");

  const tersaring = useMemo(() => {
    const q = cari.trim().toLowerCase();
    return baris.filter((b) => {
        if (pelanggan && b.pelanggan_id !== pelanggan) return false;
        if (tanggal && b.tanggal !== tanggal) return false;
        if (
          q &&
          !b.pelanggan.toLowerCase().includes(q) &&
          !(b.catatan ?? "").toLowerCase().includes(q)
        )
          return false;
      return true;
    });
  }, [baris, pelanggan, tanggal, cari]);

  const total = tersaring.reduce((a, b) => a + (Number(b.jumlah) || 0), 0);
  const adaFilter = Boolean(pelanggan || tanggal || cari);

  return (
    <div className="space-y-4">
      {!readOnly && (
        <FormSederhana jenis="saldo-awal-piutang" labelPihak="Pelanggan" pihak={pihak} />
      )}
      <LaporanTabel
        judul="Saldo Awal Piutang"
        namaFile="saldo-awal-piutang"
        idForm={readOnly ? undefined : "form-saldo-awal-piutang"}
        pesanKosong={
          adaFilter ? "Tidak ada saldo awal yang cocok dengan filter." : "Belum ada saldo awal piutang."
        }
        filter={
          <div className="no-print flex flex-wrap items-center gap-2">
            <h3 className="mr-1 text-sm font-semibold text-slate-900">Daftar Saldo Awal</h3>
            <select
              value={pelanggan}
              onChange={(e) => setPelanggan(e.target.value)}
              aria-label="Filter pelanggan"
              className={KELAS}
            >
              <option value="">Semua pelanggan</option>
              {pihak.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={tanggal}
              onChange={(e) => setTanggal(e.target.value)}
              aria-label="Filter tanggal"
              className={KELAS}
            />
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-ink-muted" />
              <input
                value={cari}
                onChange={(e) => setCari(e.target.value)}
                placeholder="Cari pelanggan / catatan"
                aria-label="Cari saldo awal"
                className={KELAS + " w-48 pl-8"}
              />
            </div>
            {adaFilter && (
              <button
                type="button"
                onClick={() => {
                  setPelanggan("");
                  setTanggal("");
                  setCari("");
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                <RotateCcw className="size-3.5" /> Reset
              </button>
            )}
          </div>
        }
        kolom={[
          { key: "tanggal", label: "Tanggal", format: "tanggal", align: "left" },
          { key: "pelanggan", label: "Pelanggan", align: "left" },
          { key: "jumlah", label: "Jumlah", format: "rupiah", align: "right" },
          { key: "jatuh_tempo", label: "Jatuh Tempo", format: "tanggal", align: "left" },
          { key: "catatan", label: "Catatan", align: "left" },
        ]}
        baris={tersaring}
        ringkasan={[
          { label: "Jumlah baris", value: String(tersaring.length) },
          { label: "Total piutang", value: "Rp " + new Intl.NumberFormat("id-ID").format(total) },
        ]}
      />
    </div>
  );
}

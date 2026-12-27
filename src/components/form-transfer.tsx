"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowRightLeft } from "lucide-react";
import { simpanDokumen } from "@/lib/actions/dokumen";
import { toast } from "@/components/toast";
import type { Opsi, ProdukOpsi } from "@/components/form-dokumen";

const kelas = "h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-800 focus:outline-none";

/** Form transfer stok antar cabang: kurangi stok asal, tambah stok tujuan, catat dua kartu stok. */
export function FormTransfer({
  produk,
  cabang,
}: {
  produk: ProdukOpsi[];
  cabang: Opsi[];
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [tanggal, setTanggal] = useState(new Date().toLocaleDateString("en-CA"));
  const [dari, setDari] = useState(cabang[0]?.value ?? "");
  const [ke, setKe] = useState(cabang[1]?.value ?? cabang[0]?.value ?? "");
  const [produkId, setProdukId] = useState(produk[0]?.id ?? "");
  const [qty, setQty] = useState("1");
  const [keterangan, setKeterangan] = useState("");

  function simpan() {
    start(async () => {
      try {
        await simpanDokumen("transfer", {
          tanggal,
          dari_cabang_id: dari,
          ke_cabang_id: ke,
          keterangan: keterangan || null,
          items: [{ produk_id: produkId, qty: Number(qty) || 0 }],
        });
        toast("Transfer stok tersimpan");
        setQty("1");
        setKeterangan("");
        router.refresh();
      } catch (e) {
        toast(e instanceof Error ? e.message : "Gagal menyimpan transfer", "gagal");
      }
    });
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm print:hidden">
      <h2 className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-slate-800">
        <ArrowRightLeft className="size-4" /> Transfer Stok Antar Cabang
      </h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <div className="lg:col-span-1">
          <label className="mb-1 block text-xs font-medium text-slate-600">Tanggal</label>
          <input type="date" className={kelas} value={tanggal} onChange={(e) => setTanggal(e.target.value)} />
        </div>
        <div className="lg:col-span-1">
          <label className="mb-1 block text-xs font-medium text-slate-600">Dari cabang</label>
          <select className={kelas} value={dari} onChange={(e) => setDari(e.target.value)}>
            {cabang.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </select>
        </div>
        <div className="lg:col-span-1">
          <label className="mb-1 block text-xs font-medium text-slate-600">Ke cabang</label>
          <select className={kelas} value={ke} onChange={(e) => setKe(e.target.value)}>
            {cabang.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </select>
        </div>
        <div className="lg:col-span-1">
          <label className="mb-1 block text-xs font-medium text-slate-600">Produk</label>
          <select className={kelas} value={produkId} onChange={(e) => setProdukId(e.target.value)}>
            {produk.map((x) => (
              <option key={x.id} value={x.id}>{x.kode} - {x.nama}</option>
            ))}
          </select>
        </div>
        <div className="lg:col-span-1">
          <label className="mb-1 block text-xs font-medium text-slate-600">Qty</label>
          <input type="number" min="1" className={kelas} value={qty} onChange={(e) => setQty(e.target.value)} />
        </div>
        <div className="lg:col-span-1">
          <label className="mb-1 block text-xs font-medium text-slate-600">Keterangan</label>
          <input className={kelas} value={keterangan} onChange={(e) => setKeterangan(e.target.value)} />
        </div>
      </div>
      <div className="mt-3 flex justify-end">
        <button
          onClick={simpan}
          disabled={pending}
          className="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
        >
          {pending ? "Menyimpan..." : "Simpan Transfer"}
        </button>
      </div>
    </div>
  );
}

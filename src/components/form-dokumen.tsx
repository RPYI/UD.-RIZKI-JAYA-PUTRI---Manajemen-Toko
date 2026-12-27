"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Save, Trash2 } from "lucide-react";
import { simpanDokumen, type JenisDokumen } from "@/lib/actions/dokumen";
import { toast } from "@/components/toast";

export interface Opsi {
  value: string;
  label: string;
}

export interface ProdukOpsi {
  id: string;
  kode: string;
  nama: string;
  hpp: number;
  harga_jual: number;
}

type JenisForm = "pembelian" | "retur" | "saldo-awal-stok" | "penyesuaian";

interface Baris {
  produk_id: string;
  qty: string;
  harga: string;
}

const LABEL_PRODUK = "Produk";
const kelas = "h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-800 focus:outline-none";

const INFO: Record<JenisForm, { tombol: string; qty: string; harga: boolean }> = {
  pembelian: { tombol: "Simpan Pembelian", qty: "Qty", harga: true },
  retur: { tombol: "Simpan Retur", qty: "Qty Retur", harga: true },
  "saldo-awal-stok": { tombol: "Simpan Saldo Awal Stok", qty: "Qty", harga: true },
  penyesuaian: { tombol: "Simpan Penyesuaian", qty: "Stok Fisik", harga: false },
};

const rp = new Intl.NumberFormat("id-ID");

/** Form dokumen stok: pembelian, retur, saldo awal stok, penyesuaian. */
export function FormDokumen({
  jenis,
  produk,
  cabang,
  supplier = [],
  pembelian = [],
}: {
  jenis: JenisForm;
  produk: ProdukOpsi[];
  cabang: Opsi[];
  supplier?: Opsi[];
  pembelian?: Opsi[];
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const info = INFO[jenis];
  const hariIni = useMemo(() => new Date().toLocaleDateString("en-CA"), []);
  const [tanggal, setTanggal] = useState(hariIni);
  const [cabangId, setCabangId] = useState(cabang[0]?.value ?? "");
  const [supplierId, setSupplierId] = useState(supplier[0]?.value ?? "");
  const [beliId, setBeliId] = useState(pembelian[0]?.value ?? "");
  const [statusBayar, setStatusBayar] = useState<"lunas" | "hutang">("lunas");
  const [jatuhTempo, setJatuhTempo] = useState("");
  const [catatan, setCatatan] = useState("");
  const [baris, setBaris] = useState<Baris[]>([{ produk_id: produk[0]?.id ?? "", qty: "1", harga: String(produk[0]?.hpp ?? 0) }]);

  function ubah(i: number, patch: Partial<Baris>) {
    setBaris((s) => s.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));
  }

  function pilihProduk(i: number, id: string) {
    const p = produk.find((x) => x.id === id);
    ubah(i, { produk_id: id, harga: String(p?.hpp ?? 0) });
  }

  const total = baris.reduce((a, r) => a + (Number(r.qty) || 0) * (Number(r.harga) || 0), 0);

  function simpan() {
    start(async () => {
      try {
        const items = baris.map((r) => ({
          produk_id: r.produk_id,
          qty: Number(r.qty) || 0,
          ...(info.harga ? { harga_satuan: Number(r.harga) || 0 } : {}),
        }));
        const hasil = await simpanDokumen(jenis as JenisDokumen, {
          tanggal,
          cabang_id: cabangId,
          supplier_id: jenis === "pembelian" ? supplierId || null : undefined,
          pembelian_id: jenis === "retur" ? beliId || null : undefined,
          status_bayar: jenis === "pembelian" ? statusBayar : undefined,
          jatuh_tempo: jenis === "pembelian" && statusBayar === "hutang" ? jatuhTempo || null : null,
          catatan: jenis === "pembelian" ? catatan : null,
          keterangan: jenis === "retur" || jenis === "penyesuaian" ? catatan : null,
          items,
        });
        toast("Tersimpan" + ("nomor" in hasil ? ": " + hasil.nomor : ""));
        setBaris([{ produk_id: produk[0]?.id ?? "", qty: "1", harga: String(produk[0]?.hpp ?? 0) }]);
        setCatatan("");
        router.refresh();
      } catch (e) {
        toast(e instanceof Error ? e.message : "Gagal menyimpan", "gagal");
      }
    });
  }

  return (
    <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="grid gap-3 sm:grid-cols-4">
        <label className="space-y-1">
          <span className="text-[11px] font-medium text-slate-500">Tanggal</span>
          <input type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} className={kelas + " w-full"} />
        </label>
        <label className="space-y-1">
          <span className="text-[11px] font-medium text-slate-500">Cabang</span>
          <select value={cabangId} onChange={(e) => setCabangId(e.target.value)} className={kelas + " w-full"}>
            {cabang.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
        {jenis === "pembelian" && (
          <>
            <label className="space-y-1">
              <span className="text-[11px] font-medium text-slate-500">Supplier</span>
              <select value={supplierId} onChange={(e) => setSupplierId(e.target.value)} className={kelas + " w-full"}>
                <option value="">Tanpa supplier</option>
                {supplier.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-medium text-slate-500">Status bayar</span>
              <select
                value={statusBayar}
                onChange={(e) => setStatusBayar(e.target.value as "lunas" | "hutang")}
                className={kelas + " w-full"}
              >
                <option value="lunas">Lunas</option>
                <option value="hutang">Hutang (tempo)</option>
              </select>
            </label>
          </>
        )}
        {jenis === "pembelian" && statusBayar === "hutang" && (
          <label className="space-y-1">
            <span className="text-[11px] font-medium text-slate-500">Jatuh tempo</span>
            <input type="date" value={jatuhTempo} onChange={(e) => setJatuhTempo(e.target.value)} className={kelas + " w-full"} />
          </label>
        )}
        {jenis === "retur" && (
          <label className="space-y-1 sm:col-span-2">
            <span className="text-[11px] font-medium text-slate-500">Pembelian asal (opsional)</span>
            <select value={beliId} onChange={(e) => setBeliId(e.target.value)} className={kelas + " w-full"}>
              <option value="">Tanpa referensi</option>
              {pembelian.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
            <tr>
              <th className="px-2 py-2 font-semibold">{LABEL_PRODUK}</th>
              <th className="w-28 px-2 py-2 font-semibold">{info.qty}</th>
              {info.harga && <th className="w-32 px-2 py-2 font-semibold">Harga Satuan</th>}
              {info.harga && <th className="w-28 px-2 py-2 text-right font-semibold">Subtotal</th>}
              <th className="w-10 px-2 py-2" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {baris.map((r, i) => (
              <tr key={i}>
                <td className="px-2 py-1.5">
                  <select value={r.produk_id} onChange={(e) => pilihProduk(i, e.target.value)} className={kelas + " w-full"}>
                    {produk.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.kode} - {p.nama}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="px-2 py-1.5">
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={r.qty}
                    onChange={(e) => ubah(i, { qty: e.target.value })}
                    className={kelas + " angka w-full text-right tabular-nums"}
                  />
                </td>
                {info.harga && (
                  <td className="px-2 py-1.5">
                    <input
                      type="number"
                      min={0}
                      value={r.harga}
                      onChange={(e) => ubah(i, { harga: e.target.value })}
                      className={kelas + " angka w-full text-right tabular-nums"}
                    />
                  </td>
                )}
                {info.harga && (
                  <td className="angka px-2 py-1.5 text-right tabular-nums text-slate-700">
                    Rp {rp.format((Number(r.qty) || 0) * (Number(r.harga) || 0))}
                  </td>
                )}
                <td className="px-2 py-1.5">
                  <button
                    type="button"
                    onClick={() => setBaris((s) => (s.length === 1 ? s : s.filter((_, idx) => idx !== i)))}
                    aria-label="Hapus baris"
                    className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <button
        type="button"
        onClick={() => setBaris((s) => [...s, { produk_id: produk[0]?.id ?? "", qty: "1", harga: String(produk[0]?.hpp ?? 0) }])}
        className="flex h-9 items-center gap-1.5 rounded-lg border border-dashed border-slate-300 px-3 text-xs font-medium text-slate-600 hover:bg-slate-50"
      >
        <Plus className="size-4" /> Tambah baris
      </button>

      <label className="block space-y-1">
        <span className="text-[11px] font-medium text-slate-500">{jenis === "pembelian" ? "Catatan" : "Keterangan"}</span>
        <input value={catatan} onChange={(e) => setCatatan(e.target.value)} className={kelas + " w-full"} />
      </label>

      <div className="flex items-center justify-between border-t border-slate-100 pt-3">
        {info.harga ? (
          <p className="angka text-sm font-semibold tabular-nums text-slate-900">Total Rp {rp.format(total)}</p>
        ) : (
          <span />
        )}
        <button
          type="button"
          onClick={simpan}
          disabled={pending}
          className="flex h-10 items-center gap-2 rounded-lg bg-red-600 px-4 text-sm font-semibold text-white shadow-sm hover:bg-red-700 disabled:opacity-60"
        >
          <Save className="size-4" /> {pending ? "Menyimpan..." : info.tombol}
        </button>
      </div>
    </div>
  );
}

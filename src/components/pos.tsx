"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Minus, Plus, Printer, Search, ShoppingCart, Trash2 } from "lucide-react";
import { simpanDokumen } from "@/lib/actions/dokumen";
import { toast } from "@/components/toast";

export interface ProdukPos {
  id: string;
  kode: string;
  nama: string;
  satuan: string;
  kategori_id: string | null;
  harga_jual: number;
  hpp: number;
}

export interface PelangganPos {
  id: string;
  nama: string;
  poin: number;
}

export interface CabangPos {
  id: string;
  nama: string;
}

interface Baris {
  produk_id: string;
  qty: number;
}

interface Struk {
  nomor: string;
  tanggal: string;
  cabang: string;
  pelanggan: string | null;
  items: { nama: string; qty: number; harga: number }[];
  subtotal: number;
  diskon: number;
  total: number;
  bayar: number;
  kembali: number;
  metode: string;
  status: string;
}

const rp = new Intl.NumberFormat("id-ID");
const kelas = "h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm text-slate-800 focus:outline-none";

/** Layar kasir: cari produk, keranjang, diskon, bayar, cetak struk. */
export function Pos({
  produk,
  kategori,
  pelanggan,
  cabang,
  stok,
  cabangAwal,
  kasirId,
  lihatHpp,
  toko,
}: {
  produk: ProdukPos[];
  kategori: { id: string; nama: string }[];
  pelanggan: PelangganPos[];
  cabang: CabangPos[];
  stok: { produk_id: string; cabang_id: string; qty: number }[];
  cabangAwal: string;
  kasirId: string | null;
  lihatHpp: boolean;
  toko: { nama: string; alamat: string; telepon: string; footer: string };
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const cariRef = useRef<HTMLInputElement>(null);
  const [cabangId, setCabangId] = useState(cabangAwal);
  const [cari, setCari] = useState("");
  const [kategoriId, setKategoriId] = useState("");
  const [baris, setBaris] = useState<Baris[]>([]);
  const [pelangganId, setPelangganId] = useState("");
  const [diskon, setDiskon] = useState("0");
  const [metode, setMetode] = useState<"tunai" | "qris" | "transfer" | "kredit">("tunai");
  const [bayar, setBayar] = useState("");
  const [poinPakai, setPoinPakai] = useState("0");
  const [struk, setStruk] = useState<Struk | null>(null);
  const [bukaKeranjang, setBukaKeranjang] = useState(false);

  const stokMap = useMemo(() => {
    const m = new Map<string, number>();
    for (const s of stok) if (s.cabang_id === cabangId) m.set(s.produk_id, s.qty);
    return m;
  }, [stok, cabangId]);

  const hasilCari = useMemo(() => {
    const q = cari.trim().toLowerCase();
    const list = produk.filter((p) => {
      if (kategoriId && p.kategori_id !== kategoriId) return false;
      if (!q) return true;
      return p.kode.toLowerCase().includes(q) || p.nama.toLowerCase().includes(q);
    });
    return list.slice(0, 8);
  }, [cari, produk, kategoriId]);

  // pintasan: "/" atau F2 memfokuskan kolom cari/scan SKU
  useEffect(() => {
    function tekan(e: KeyboardEvent) {
      const t = e.target as HTMLElement | null;
      const sedangKetik = t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName);
      if ((e.key === "/" && !sedangKetik) || e.key === "F2") {
        e.preventDefault();
        cariRef.current?.focus();
        cariRef.current?.select();
      }
    }
    window.addEventListener("keydown", tekan);
    return () => window.removeEventListener("keydown", tekan);
  }, []);

  const detail = baris.map((b) => {
    const p = produk.find((x) => x.id === b.produk_id)!;
    return { ...b, produk: p, subtotal: b.qty * p.harga_jual };
  });
  const subtotal = detail.reduce((a, d) => a + d.subtotal, 0);
  const total = Math.max(subtotal - (Number(diskon) || 0), 0);
  const kembali = Math.max((Number(bayar) || 0) - total, 0);
  const pelangganAktif = pelanggan.find((p) => p.id === pelangganId);

  function tambah(id: string) {
    const sisa = stokMap.get(id) ?? 0;
    setBaris((s) => {
      const ada = s.find((x) => x.produk_id === id);
      if (ada) return s.map((x) => (x.produk_id === id ? { ...x, qty: Math.min(x.qty + 1, sisa) } : x));
      if (sisa <= 0) {
        toast("Stok produk ini habis di cabang aktif", "gagal");
        return s;
      }
      return [...s, { produk_id: id, qty: 1 }];
    });
    setCari("");
    cariRef.current?.focus();
  }

  function ubahQty(id: string, qty: number) {
    const sisa = stokMap.get(id) ?? 0;
    setBaris((s) => s.map((x) => (x.produk_id === id ? { ...x, qty: Math.max(1, Math.min(qty, sisa)) } : x)));
  }

  function bayarSekarang() {
    if (baris.length === 0) {
      toast("Keranjang masih kosong", "gagal");
      return;
    }
    if (metode === "kredit" && !pelangganId) {
      toast("Bayar tempo wajib pilih pelanggan", "gagal");
      return;
    }
    if (metode === "tunai" && (Number(bayar) || 0) < total) {
      toast("Uang bayar kurang dari total", "gagal");
      return;
    }
    start(async () => {
      try {
        const hasil = await simpanDokumen("penjualan", {
          cabang_id: cabangId,
          kasir_id: kasirId,
          pelanggan_id: pelangganId || null,
          items: detail.map((d) => ({
            produk_id: d.produk_id,
            qty: d.qty,
            harga_jual: d.produk.harga_jual,
            hpp: d.produk.hpp,
          })),
          diskon: Number(diskon) || 0,
          metode_bayar: metode,
          bayar: Number(bayar) || 0,
          poin_pakai: Number(poinPakai) || 0,
        });
        if (!("nomor" in hasil)) throw new Error("Gagal menyimpan penjualan");
        setStruk({
          nomor: hasil.nomor,
          tanggal: new Date().toLocaleString("id-ID"),
          cabang: cabang.find((c) => c.id === cabangId)?.nama ?? "-",
          pelanggan: pelangganAktif?.nama ?? null,
          items: detail.map((d) => ({ nama: d.produk.nama, qty: d.qty, harga: d.produk.harga_jual })),
          subtotal,
          diskon: Number(diskon) || 0,
          total: hasil.total,
          bayar: metode === "kredit" ? 0 : Number(bayar) || 0,
          kembali: metode === "kredit" ? 0 : kembali,
          metode,
          status: metode === "kredit" ? "piutang" : "lunas",
        });
        setBaris([]);
        setBukaKeranjang(false);
        setDiskon("0");
        setBayar("");
        setPoinPakai("0");
        toast("Penjualan " + hasil.nomor + " tersimpan");
        router.refresh();
      } catch (e) {
        toast(e instanceof Error ? e.message : "Gagal menyimpan penjualan", "gagal");
      }
    });
  }

  const kolomKanan = (
    <>
          <div className="rounded-xl border border-line bg-surface shadow-sm">
            <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-3 text-sm font-semibold text-slate-800">
              <ShoppingCart className="size-4" /> Keranjang ({baris.length})
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-3 py-2.5 font-semibold">Produk</th>
                    <th className="w-32 px-3 py-2 font-semibold">Qty</th>
                    <th className="w-28 px-3 py-2 text-right font-semibold">Subtotal</th>
                    <th className="w-10 px-3 py-2" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {detail.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-3 py-8 text-center text-sm text-slate-500">
                        Belum ada item. Cari produk lalu tekan Enter.
                      </td>
                    </tr>
                  )}
                  {detail.map((d) => (
                    <tr key={d.produk_id}>
                      <td className="px-3 py-2.5">
                        <span className="block text-sm font-medium text-slate-800">{d.produk.nama}</span>
                        <span className="block text-[11px] text-slate-500">
                          Rp {rp.format(d.produk.harga_jual)}
                          {lihatHpp ? " · HPP Rp " + rp.format(d.produk.hpp) : ""}
                        </span>
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => ubahQty(d.produk_id, d.qty - 1)}
                            aria-label="Kurangi qty"
                            className="rounded-md border border-line p-1 text-slate-600 hover:bg-slate-50"
                          >
                            <Minus className="size-3.5" />
                          </button>
                          <input
                            type="number"
                            value={d.qty}
                            min={1}
                            onChange={(e) => ubahQty(d.produk_id, Number(e.target.value) || 1)}
                            className="angka h-8 w-16 rounded-md border border-line px-2 text-right text-sm tabular-nums"
                          />
                          <button
                            onClick={() => ubahQty(d.produk_id, d.qty + 1)}
                            aria-label="Tambah qty"
                            className="rounded-md border border-line p-1 text-slate-600 hover:bg-slate-50"
                          >
                            <Plus className="size-3.5" />
                          </button>
                        </div>
                      </td>
                      <td className="angka px-3 py-2.5 text-right font-medium tabular-nums text-slate-900">
                        Rp {rp.format(d.subtotal)}
                      </td>
                      <td className="px-3 py-2.5">
                        <button
                          onClick={() => setBaris((s) => s.filter((x) => x.produk_id !== d.produk_id))}
                          aria-label="Hapus item"
                          className="inline-flex size-8 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-accent-strong"
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="space-y-3 rounded-xl border border-line bg-surface p-4 shadow-sm">
            <label className="block space-y-1">
              <span className="text-[11px] font-medium text-slate-500">Pelanggan</span>
              <select value={pelangganId} onChange={(e) => setPelangganId(e.target.value)} className={kelas}>
                <option value="">Umum (tanpa pelanggan)</option>
                {pelanggan.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nama} · {p.poin} poin
                  </option>
                ))}
              </select>
            </label>

            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1">
                <span className="text-[11px] font-medium text-slate-500">Diskon (Rp)</span>
                <input
                  type="number"
                  min={0}
                  value={diskon}
                  onChange={(e) => setDiskon(e.target.value)}
                  className={kelas + " angka tabular-nums"}
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-medium text-slate-500">Poin dipakai</span>
                <input
                  type="number"
                  min={0}
                  max={pelangganAktif?.poin ?? 0}
                  value={poinPakai}
                  onChange={(e) => setPoinPakai(e.target.value)}
                  disabled={!pelangganAktif}
                  className={kelas + " angka tabular-nums disabled:bg-slate-50"}
                />
              </label>
            </div>

            <div className="space-y-1 rounded-lg bg-slate-50 p-3 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="angka tabular-nums">Rp {rp.format(subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Diskon</span>
                <span className="angka tabular-nums">- Rp {rp.format(Number(diskon) || 0)}</span>
              </div>
              <div className="flex justify-between border-t border-line pt-2 text-base font-semibold text-slate-900">
                <span>Total</span>
                <span className="angka tabular-nums">Rp {rp.format(total)}</span>
              </div>
            </div>

            <label className="block space-y-1">
              <span className="text-[11px] font-medium text-slate-500">Metode bayar</span>
              <select
                value={metode}
                onChange={(e) => setMetode(e.target.value as typeof metode)}
                className={kelas}
              >
                <option value="tunai">Tunai</option>
                <option value="qris">QRIS</option>
                <option value="transfer">Transfer</option>
                <option value="kredit">Tempo (piutang)</option>
              </select>
            </label>

            {metode !== "kredit" && (
              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-slate-500">Uang bayar</span>
                  <input
                    type="number"
                    min={0}
                    value={bayar}
                    onChange={(e) => setBayar(e.target.value)}
                    placeholder={String(total)}
                    className={kelas + " angka tabular-nums"}
                  />
                </label>
                <div className="space-y-1">
                  <span className="text-[11px] font-medium text-slate-500">Kembalian</span>
                  <p className="angka h-10 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-semibold tabular-nums text-emerald-700">
                    Rp {rp.format(kembali)}
                  </p>
                </div>
              </div>
            )}

            <button
              onClick={bayarSekarang}
              disabled={pending}
              className="h-11 w-full rounded-lg bg-accent-strong text-sm font-semibold text-white shadow-sm hover:bg-accent-deeper disabled:opacity-60"
            >
              {pending ? "Menyimpan..." : metode === "kredit" ? "Simpan Penjualan Tempo" : "Bayar & Cetak Struk"}
            </button>
          </div>
    </>
  );

  return (
    <div className="grid min-w-0 gap-4 pb-32 lg:grid-cols-5 lg:pb-0">
      <div className="min-w-0 space-y-3 lg:col-span-3">
        <div className="space-y-3 rounded-xl border border-line bg-surface p-4 shadow-sm">
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="space-y-1">
              <span className="text-[11px] font-medium text-slate-500">Cabang</span>
              <select value={cabangId} onChange={(e) => setCabangId(e.target.value)} className={kelas}>
                {cabang.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nama}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-medium text-slate-500">Cari / scan SKU</span>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                <input
                  ref={cariRef}
                  value={cari}
                  onChange={(e) => setCari(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && hasilCari[0]) {
                      e.preventDefault();
                      tambah(hasilCari[0].id);
                    }
                  }}
                  placeholder="Kode atau nama produk (/ atau F2)"
                  aria-label="Cari atau scan SKU produk"
                  className={kelas + " pl-9 focus-visible:ring-2 focus-visible:ring-brand/30"}
                />
              </div>
            </label>
          </div>

          {kategori.length > 0 && (
            <div
              className="scrollbar-tipis -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1"
              role="group"
              aria-label="Filter kategori produk"
            >
              <button
                onClick={() => setKategoriId("")}
                aria-pressed={kategoriId === ""}
                className={
                  "shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium transition-colors " +
                  (kategoriId === ""
                    ? "bg-brand text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200")
                }
              >
                Semua
              </button>
              {kategori.map((k) => (
                <button
                  key={k.id}
                  onClick={() => setKategoriId(k.id)}
                  aria-pressed={kategoriId === k.id}
                  className={
                    "shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium transition-colors " +
                    (kategoriId === k.id
                      ? "bg-brand text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200")
                  }
                >
                  {k.nama}
                </button>
              ))}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {hasilCari.map((p) => {
              const sisa = stokMap.get(p.id) ?? 0;
              const warnaStok =
                sisa <= 0
                  ? "bg-red-50 text-accent-strong"
                  : sisa <= 5
                    ? "bg-amber-50 text-amber-700"
                    : "bg-emerald-50 text-emerald-700";
              return (
                <button
                  key={p.id}
                  onClick={() => tambah(p.id)}
                  className="flex flex-col gap-1 rounded-xl border border-line bg-surface p-2.5 text-left transition-colors hover:border-blue-300 hover:bg-blue-50/40 active:bg-blue-50"
                >
                  <span className="line-clamp-2 text-xs font-medium text-slate-800 sm:text-sm">{p.nama}</span>
                  <span className="truncate text-[10px] text-slate-500">{p.kode}</span>
                  <span className="angka whitespace-nowrap text-sm font-semibold tabular-nums text-slate-900">
                    Rp {rp.format(p.harga_jual)}
                  </span>
                  <span className="flex w-full items-center justify-between gap-1">
                    <span className={"rounded-full px-1.5 py-0.5 text-[10px] font-medium " + warnaStok}>
                      stok {sisa}
                    </span>
                    <span
                      aria-hidden
                      className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand text-white"
                    >
                      <Plus className="size-3.5" />
                    </span>
                  </span>
                </button>
              );
            })}
            {hasilCari.length === 0 && (
              <p className="col-span-2 text-xs text-slate-500 sm:col-span-3">Produk tidak ditemukan.</p>
            )}
          </div>
        </div>

      </div>

      <div className="hidden min-w-0 space-y-3 lg:col-span-2 lg:block">{kolomKanan}</div>

      {baris.length > 0 && !bukaKeranjang && (
        <button
          type="button"
          onClick={() => setBukaKeranjang(true)}
          className="no-print fixed inset-x-0 bottom-16 z-30 flex h-14 items-center justify-between gap-3 border-t border-brand-ink/20 bg-linear-to-r from-brand to-brand-ink px-4 text-white shadow-[0_-4px_12px_rgba(15,23,42,0.15)] lg:hidden"
        >
          <span className="flex items-center gap-2 text-sm font-semibold">
            <ShoppingCart className="size-4" /> Lihat Keranjang ({baris.length})
          </span>
          <span className="angka text-sm font-bold tabular-nums">Rp {rp.format(total)}</span>
        </button>
      )}

      {bukaKeranjang && (
        <div
          className="no-print fixed inset-0 z-40 flex items-end bg-slate-900/50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Keranjang dan pembayaran"
        >
          <button
            type="button"
            aria-label="Tutup keranjang"
            className="absolute inset-0"
            onClick={() => setBukaKeranjang(false)}
          />
          <div className="scrollbar-tipis relative max-h-[88vh] w-full overflow-y-auto rounded-t-2xl bg-canvas p-3 pb-6 shadow-2xl">
            <div className="mb-2 flex items-center justify-between px-1">
              <p className="text-sm font-semibold text-slate-900">Keranjang &amp; Pembayaran</p>
              <button
                type="button"
                onClick={() => setBukaKeranjang(false)}
                className="h-9 rounded-lg border border-line bg-surface px-3 text-xs font-medium text-slate-600"
              >
                Tutup
              </button>
            </div>
            <div className="space-y-3">{kolomKanan}</div>
          </div>
        </div>
      )}

      {struk && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="area-cetak w-full max-w-xs rounded-xl bg-surface p-5 shadow-xl">
            <div className="text-center">
              <p className="text-sm font-bold text-slate-900">{toko.nama}</p>
              <p className="text-[11px] text-slate-500">{struk.cabang}</p>
              {toko.alamat && <p className="text-[11px] text-slate-500">{toko.alamat}</p>}
              {toko.telepon && <p className="text-[11px] text-slate-500">Telp {toko.telepon}</p>}
            </div>
            <div className="mt-3 border-y border-dashed border-slate-300 py-2 text-[11px] text-slate-600">
              <p>No: {struk.nomor}</p>
              <p>{struk.tanggal}</p>
              <p>Pelanggan: {struk.pelanggan ?? "Umum"}</p>
            </div>
            <table className="mt-2 w-full text-[11px]">
              <tbody>
                {struk.items.map((it, i) => (
                  <tr key={i}>
                    <td className="py-1 pr-2">
                      {it.nama}
                      <br />
                      <span className="text-slate-500">
                        {it.qty} x Rp {rp.format(it.harga)}
                      </span>
                    </td>
                    <td className="py-1 text-right align-top tabular-nums">Rp {rp.format(it.qty * it.harga)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="mt-2 space-y-1 border-t border-dashed border-slate-300 pt-2 text-[11px]">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="tabular-nums">Rp {rp.format(struk.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>Diskon</span>
                <span className="tabular-nums">Rp {rp.format(struk.diskon)}</span>
              </div>
              <div className="flex justify-between text-sm font-bold">
                <span>Total</span>
                <span className="tabular-nums">Rp {rp.format(struk.total)}</span>
              </div>
              <div className="flex justify-between">
                <span>Bayar ({struk.metode})</span>
                <span className="tabular-nums">Rp {rp.format(struk.bayar)}</span>
              </div>
              <div className="flex justify-between">
                <span>Kembali</span>
                <span className="tabular-nums">Rp {rp.format(struk.kembali)}</span>
              </div>
              <div className="flex justify-between">
                <span>Status</span>
                <span className="uppercase">{struk.status}</span>
              </div>
            </div>
            <p className="mt-3 text-center text-[11px] text-slate-500">{toko.footer || "Terima kasih sudah berbelanja"}</p>

            <div className="no-print mt-4 flex gap-2">
              <button
                onClick={() => window.print()}
                className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-blue-700 text-xs font-semibold text-white hover:bg-blue-800"
              >
                <Printer className="size-4" /> Cetak Struk
              </button>
              <button
                onClick={() => setStruk(null)}
                className="h-9 rounded-lg border border-line px-3 text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

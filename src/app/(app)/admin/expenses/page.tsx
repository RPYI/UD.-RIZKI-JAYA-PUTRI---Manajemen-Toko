import Link from "next/link";
import { Filter, Pencil, Plus } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { HapusBiayaButton } from "@/components/hapus-biaya-button";
import { requireAccess } from "@/lib/auth";
import { repo } from "@/lib/data";
import { canManageExpenses } from "@/lib/permissions";
import { rupiah, tanggal as fmtTanggal } from "@/lib/utils";
import type { Cabang, KategoriBiaya } from "@/lib/types";

export const dynamic = "force-dynamic";

interface Biaya {
  id: string;
  tanggal: string;
  cabang_id: string;
  kategori_biaya_id: string;
  jumlah: number;
  keterangan: string | null;
}

const PER_HALAMAN = 10;

export default async function BiayaPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const p = await requireAccess("/admin/expenses");
  const boleh = canManageExpenses(p.role);
  const sp = await searchParams;
  const ambil = (k: string) => {
    const v = sp[k];
    return (Array.isArray(v) ? v[0] : v) ?? "";
  };

  const q = ambil("q").trim().toLowerCase();
  const fCabang = ambil("cabang");
  const fKategori = ambil("kategori");
  const dari = ambil("dari");
  const sampai = ambil("sampai");
  const hal = Math.max(Number(ambil("hal")) || 1, 1);

  const r = repo();
  const [rows, cabang, kategori] = await Promise.all([
    r.list<Biaya>("biaya_operasional"),
    r.list<Cabang>("cabang"),
    r.list<KategoriBiaya>("kategori_biaya"),
  ]);
  const namaCabang = new Map(cabang.map((c) => [c.id, c.nama]));
  const namaKategori = new Map(kategori.map((k) => [k.id, k.nama]));

  const hasil = rows
    .filter((b) => {
      if (fCabang && b.cabang_id !== fCabang) return false;
      if (fKategori && b.kategori_biaya_id !== fKategori) return false;
      if (dari && b.tanggal < dari) return false;
      if (sampai && b.tanggal > sampai) return false;
      if (q) {
        const teks = [namaCabang.get(b.cabang_id), namaKategori.get(b.kategori_biaya_id), b.keterangan]
          .join(" ")
          .toLowerCase();
        if (!teks.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => b.tanggal.localeCompare(a.tanggal));

  const totalHalaman = Math.max(Math.ceil(hasil.length / PER_HALAMAN), 1);
  const halaman = Math.min(hal, totalHalaman);
  const tampil = hasil.slice((halaman - 1) * PER_HALAMAN, halaman * PER_HALAMAN);
  const total = hasil.reduce((a, b) => a + (Number(b.jumlah) || 0), 0);
  const bulanIni = new Date().toLocaleDateString("en-CA").slice(0, 7);
  const totalBulan = rows
    .filter((b) => b.tanggal.startsWith(bulanIni))
    .reduce((a, b) => a + (Number(b.jumlah) || 0), 0);

  const kelasFilter =
    "h-9 rounded-lg border border-line bg-slate-50 px-2.5 text-xs font-medium text-slate-700 focus:outline-none";
  const nomor = (n: number) => {
    const s = new URLSearchParams();
    if (q) s.set("q", q);
    if (fCabang) s.set("cabang", fCabang);
    if (fKategori) s.set("kategori", fKategori);
    if (dari) s.set("dari", dari);
    if (sampai) s.set("sampai", sampai);
    s.set("hal", String(n));
    return "/admin/expenses?" + s.toString();
  };

  return (
    <div className="space-y-4">
      <PageHeader judul="Biaya Operasional" deskripsi="Pengeluaran rutin toko per cabang." />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-line bg-surface p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Biaya bulan ini</p>
          <p className="angka mt-1 text-xl font-semibold tabular-nums text-slate-900">{rupiah(totalBulan)}</p>
        </div>
        <div className="rounded-xl border border-line bg-surface p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Total sesuai filter</p>
          <p className="angka mt-1 text-xl font-semibold tabular-nums text-slate-900">{rupiah(total)}</p>
        </div>
        <div className="rounded-xl border border-line bg-surface p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Jumlah baris</p>
          <p className="angka mt-1 text-xl font-semibold tabular-nums text-slate-900">{hasil.length}</p>
        </div>
      </div>

      <div className="rounded-xl border border-line bg-surface shadow-sm">
        <form method="get" action="/admin/expenses" className="flex flex-wrap items-center gap-2 border-b border-line p-3">
          <Filter className="size-4 text-slate-400" />
          <input
            name="q"
            defaultValue={q}
            placeholder="Cari keterangan..."
            className="h-9 min-w-40 flex-1 rounded-lg border border-line bg-slate-50 px-2.5 text-xs text-slate-700 focus:outline-none"
          />
          <select name="cabang" defaultValue={fCabang} aria-label="Filter cabang" className={kelasFilter}>
            <option value="">Cabang: semua</option>
            {cabang.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nama}
              </option>
            ))}
          </select>
          <select name="kategori" defaultValue={fKategori} aria-label="Filter kategori" className={kelasFilter}>
            <option value="">Kategori: semua</option>
            {kategori.map((k) => (
              <option key={k.id} value={k.id}>
                {k.nama}
              </option>
            ))}
          </select>
          <input type="date" name="dari" defaultValue={dari} aria-label="Dari tanggal" className={kelasFilter} />
          <input type="date" name="sampai" defaultValue={sampai} aria-label="Sampai tanggal" className={kelasFilter} />
          <button
            type="submit"
            className="h-9 rounded-lg border border-line px-3 text-xs font-medium text-slate-600 hover:bg-slate-50"
          >
            Terapkan
          </button>
          {boleh && (
            <Link
              href="/admin/expenses/new"
              className="ml-auto flex h-9 items-center gap-1.5 rounded-lg bg-red-600 px-3.5 text-xs font-semibold text-white shadow-sm hover:bg-red-700"
            >
              <Plus className="size-4" /> Tambah Biaya
            </Link>
          )}
        </form>

        <ul className="no-print space-y-2 p-3 md:hidden">
          {tampil.length === 0 && (
            <li className="rounded-xl border border-line p-6 text-center text-sm text-slate-500">
              Belum ada biaya operasional.
            </li>
          )}
          {tampil.map((row) => (
            <li key={row.id} className="rounded-xl border border-line bg-surface p-3 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900">
                    {row.keterangan || "Tanpa keterangan"}
                  </p>
                  <p className="text-[11px] text-ink-muted">
                    {fmtTanggal(row.tanggal)} - {namaCabang.get(row.cabang_id) ?? "-"}
                  </p>
                </div>
                <span className="angka shrink-0 text-sm font-semibold tabular-nums text-slate-900">
                  {rupiah(Number(row.jumlah) || 0)}
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between gap-2">
                <span className="inline-flex rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700">
                  {namaKategori.get(row.kategori_biaya_id) ?? "-"}
                </span>
                {boleh && (
                  <span className="flex gap-1">
                    <Link
                      href={"/admin/expenses/" + row.id + "/edit"}
                      aria-label="Ubah biaya"
                      className="inline-flex size-9 items-center justify-center rounded-lg border border-line text-slate-500 hover:bg-blue-50 hover:text-blue-700"
                    >
                      <Pencil className="size-4" />
                    </Link>
                    <HapusBiayaButton id={row.id} label={namaKategori.get(row.kategori_biaya_id) ?? row.id} />
                  </span>
                )}
              </div>
            </li>
          ))}
        </ul>

        <div className="hidden overflow-x-auto md:block print:block">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-3 py-2.5 font-semibold">Tanggal</th>
                <th className="px-3 py-2.5 font-semibold">Kategori</th>
                <th className="px-3 py-2.5 font-semibold">Cabang</th>
                <th className="px-3 py-2.5 font-semibold">Keterangan</th>
                <th className="px-3 py-2.5 text-right font-semibold">Jumlah</th>
                {boleh && <th className="px-3 py-2.5 text-right font-semibold">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tampil.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-3 py-8 text-center text-sm text-slate-500">
                    Belum ada biaya operasional.
                  </td>
                </tr>
              )}
              {tampil.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50">
                  <td className="angka whitespace-nowrap px-3 py-2.5 tabular-nums text-slate-700">
                    {fmtTanggal(row.tanggal)}
                  </td>
                  <td className="px-3 py-2.5">
                    <span className="inline-flex rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700">
                      {namaKategori.get(row.kategori_biaya_id) ?? "-"}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-slate-700">{namaCabang.get(row.cabang_id) ?? "-"}</td>
                  <td className="max-w-72 truncate px-3 py-2.5 text-slate-600">{row.keterangan ?? "-"}</td>
                  <td className="angka whitespace-nowrap px-3 py-2.5 text-right font-medium tabular-nums text-slate-900">
                    {rupiah(Number(row.jumlah) || 0)}
                  </td>
                  {boleh && (
                    <td className="whitespace-nowrap px-3 py-2.5 text-right">
                      <Link
                        href={"/admin/expenses/" + row.id + "/edit"}
                        aria-label="Ubah biaya"
                        className="inline-flex size-8 items-center justify-center rounded-md text-slate-500 hover:bg-blue-50 hover:text-blue-700"
                      >
                        <Pencil className="size-4" />
                      </Link>
                      <HapusBiayaButton id={row.id} label={namaKategori.get(row.kategori_biaya_id) ?? row.id} />
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-line px-4 py-3 text-xs text-slate-500">
          <span>
            {hasil.length === 0
              ? "0 data"
              : (halaman - 1) * PER_HALAMAN + 1 + "-" + Math.min(halaman * PER_HALAMAN, hasil.length) + " dari " + hasil.length + " data"}
          </span>
          <span className="flex items-center gap-2">
            {halaman > 1 && (
              <Link href={nomor(halaman - 1)} className="rounded-md border border-line px-2 py-1">
                Sebelumnya
              </Link>
            )}
            <span className="angka tabular-nums">
              {halaman} / {totalHalaman}
            </span>
            {halaman < totalHalaman && (
              <Link href={nomor(halaman + 1)} className="rounded-md border border-line px-2 py-1">
                Berikutnya
              </Link>
            )}
          </span>
        </div>
      </div>
    </div>
  );
}

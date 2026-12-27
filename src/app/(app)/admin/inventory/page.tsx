import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { LaporanTabel } from "@/components/laporan-tabel";
import { FormTransfer } from "@/components/form-transfer";
import { requireAccess } from "@/lib/auth";
import { isReadOnly } from "@/lib/rbac";
import { repo } from "@/lib/data";
import { rupiah } from "@/lib/utils";
import type { Cabang, KartuStok, Produk } from "@/lib/types";

export const dynamic = "force-dynamic";

const LABEL_TIPE: Record<string, string> = {
  saldo_awal: "Saldo awal",
  pembelian: "Pembelian",
  penjualan: "Penjualan",
  retur_pembelian: "Retur pembelian",
  penyesuaian: "Penyesuaian",
  transfer_keluar: "Transfer keluar",
  transfer_masuk: "Transfer masuk",
};

export default async function InventoryPage() {
  const p = await requireAccess("/admin/inventory");
  const ro = isReadOnly(p.role, "/admin/inventory");
  const r = repo();
  const [produk, cabang, stok, kartu] = await Promise.all([
    r.list<Produk>("produk"),
    r.list<Cabang>("cabang"),
    r.listStok(),
    r.list<KartuStok>("kartu_stok"),
  ]);
  const petaProduk = new Map(produk.map((x) => [x.id, x]));
  const namaCabang = new Map(cabang.map((c) => [c.id, c.nama]));

  const totalNilai = stok.reduce(
    (a, s) => a + (Number(s.qty) || 0) * (Number(petaProduk.get(s.produk_id)?.hpp) || 0),
    0,
  );
  const menipis = stok.filter((s) => {
    const p = petaProduk.get(s.produk_id);
    return p && Number(s.qty) <= Number(p.stok_min);
  }).length;

  return (
    <div className="space-y-4">
      <PageHeader
        judul="Gudang & Stok"
        deskripsi="Posisi stok per cabang dan riwayat pergerakan (kartu stok)."
        kanan={
          <div className="flex gap-2">
            <Link
              href="/admin/transactions/stock-adjustments"
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              Penyesuaian Stok
            </Link>
            <Link
              href="/admin/purchases"
              className="rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700"
            >
              Pembelian / Restock
            </Link>
          </div>
        }
      />

      {!ro && (
        <FormTransfer
          produk={produk.map((x) => ({ id: x.id, kode: x.kode, nama: x.nama, hpp: x.hpp, harga_jual: x.harga_jual }))}
          cabang={cabang.map((c) => ({ value: c.id, label: c.nama }))}
        />
      )}

      <LaporanTabel
        judul="Posisi Stok"
        namaFile="posisi-stok"
        ringkasan={[
          { label: "Total nilai stok (HPP)", value: rupiah(totalNilai) },
          { label: "Baris stok", value: String(stok.length) },
          { label: "Stok menipis", value: String(menipis) },
        ]}
        kolom={[
          { key: "kode", label: "Kode" },
          { key: "produk", label: "Produk" },
          { key: "cabang", label: "Cabang" },
          { key: "qty", label: "Qty", format: "angka" },
          { key: "satuan", label: "Satuan" },
          { key: "hpp", label: "HPP", format: "rupiah" },
          { key: "nilai", label: "Nilai", format: "rupiah" },
          { key: "status", label: "Status" },
        ]}
        baris={stok.map((s) => {
          const p = petaProduk.get(s.produk_id);
          const qty = Number(s.qty) || 0;
          const hpp = Number(p?.hpp) || 0;
          return {
            kode: p?.kode ?? "-",
            produk: p?.nama ?? "-",
            cabang: namaCabang.get(s.cabang_id) ?? "-",
            qty,
            satuan: p?.satuan ?? "-",
            hpp,
            nilai: qty * hpp,
            status: p && qty <= Number(p.stok_min) ? "Menipis" : "Aman",
          };
        })}
      />

      <LaporanTabel
        judul="Kartu Stok"
        namaFile="kartu-stok"
        kolom={[
          { key: "tanggal", label: "Tanggal", format: "tanggal" },
          { key: "produk", label: "Produk" },
          { key: "cabang", label: "Cabang" },
          { key: "tipe", label: "Tipe" },
          { key: "qty", label: "Qty", format: "angka" },
          { key: "keterangan", label: "Keterangan" },
        ]}
        baris={[...kartu]
          .sort((a, b) => String(b.tanggal).localeCompare(String(a.tanggal)))
          .map((k) => ({
            tanggal: k.tanggal,
            produk: petaProduk.get(k.produk_id)?.nama ?? "-",
            cabang: namaCabang.get(k.cabang_id) ?? "-",
            tipe: LABEL_TIPE[k.tipe] ?? k.tipe,
            qty: k.qty,
            keterangan: k.keterangan,
          }))}
      />
    </div>
  );
}

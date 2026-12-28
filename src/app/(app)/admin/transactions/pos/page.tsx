import Link from "next/link";
import { Search } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Pos } from "@/components/pos";
import { requireAccess, getCabangAktif } from "@/lib/auth";
import { repo } from "@/lib/data";
import { canViewCost } from "@/lib/permissions";
import type { Cabang, KategoriProduk, Pelanggan, Produk, Stok } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function PosPage() {
  const p = await requireAccess("/admin/transactions/pos");
  const r = repo();
  const [produk, kategori, pelanggan, cabang, stok, aktif] = await Promise.all([
    r.list<Produk>("produk"),
    r.list<KategoriProduk>("kategori_produk"),
    r.list<Pelanggan>("pelanggan"),
    r.list<Cabang>("cabang"),
    r.listStok(),
    getCabangAktif(),
  ]);

  const pengaturanToko = (await r.getSetting<Record<string, unknown>>("toko")) ?? {};
  const toko = {
    nama: String(pengaturanToko.nama ?? "UD. RIZKI JAYA PUTRI"),
    alamat: String(pengaturanToko.alamat ?? ""),
    telepon: String(pengaturanToko.telepon ?? ""),
    footer: String(pengaturanToko.footer_struk ?? "Terima kasih sudah berbelanja"),
  };

  const poinRows = await r.list<{ pelanggan_id: string; tipe: string; poin: number }>("poin_reward");
  const poin = new Map<string, number>();
  for (const x of poinRows) {
    poin.set(x.pelanggan_id, (poin.get(x.pelanggan_id) ?? 0) + (x.tipe === "dapat" ? x.poin : -x.poin));
  }

  return (
    <div className="space-y-4">
      <PageHeader
        judul="Kasir (POS)"
        deskripsi="Transaksi penjualan: potong stok otomatis, piutang tempo, poin reward."
        kanan={
          <Link
            href="/admin/price-check"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-xs font-semibold text-brand shadow-sm hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
          >
            <Search className="size-3.5" /> Cek Harga &amp; Stok
          </Link>
        }
      />
      <Pos
        produk={produk
          .filter((x) => x.aktif)
          .map((x) => ({
            id: x.id,
            kode: x.kode,
            nama: x.nama,
            satuan: x.satuan,
            kategori_id: x.kategori_id ?? null,
            harga_jual: Number(x.harga_jual) || 0,
            hpp: canViewCost(p.role) ? Number(x.hpp) || 0 : 0,
          }))}
        kategori={kategori.map((k) => ({ id: k.id, nama: k.nama }))}
        pelanggan={pelanggan.map((x) => ({ id: x.id, nama: x.nama, poin: poin.get(x.id) ?? 0 }))}
        cabang={cabang.map((c) => ({ id: c.id, nama: c.nama }))}
        stok={(stok as Stok[]).map((s) => ({ produk_id: s.produk_id, cabang_id: s.cabang_id, qty: Number(s.qty) || 0 }))}
        cabangAwal={aktif?.id ?? cabang[0]?.id ?? ""}
        kasirId={p.id}
        lihatHpp={canViewCost(p.role)}
        toko={toko}
      />
    </div>
  );
}

import { PageHeader } from "@/components/page-header";
import { CekHarga } from "@/components/cek-harga";
import { requireAccess, getCabangAktif } from "@/lib/auth";
import { repo } from "@/lib/data";
import { canViewCost } from "@/lib/permissions";
import type { Cabang, KategoriProduk, Produk, Stok } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function CekHargaPage() {
  const p = await requireAccess("/admin/price-check");
  const r = repo();
  const [produk, kategori, cabang, stok, aktif] = await Promise.all([
    r.list<Produk>("produk"),
    r.list<KategoriProduk>("kategori_produk"),
    r.list<Cabang>("cabang"),
    r.listStok(),
    getCabangAktif(),
  ]);

  const lihatHpp = canViewCost(p.role);
  const namaKategori = new Map(kategori.map((k) => [k.id, k.nama]));
  const stokMap = new Map<string, number>();
  for (const s of stok as Stok[]) {
    stokMap.set(s.produk_id + "|" + s.cabang_id, Number(s.qty) || 0);
  }
  const daftarCabang = cabang
    .filter((c) => c.aktif !== false)
    .map((c) => ({ id: c.id, nama: c.nama }));

  // HPP hanya dikirim ke klien kalau role berhak; kasir & supervisor tidak menerima field ini.
  const baris = produk.map((x) => {
    const hargaJual = Number(x.harga_jual) || 0;
    const hpp = Number(x.hpp) || 0;
    const dasar = {
      id: x.id,
      kode: x.kode,
      nama: x.nama,
      kategori: x.kategori_id ? (namaKategori.get(x.kategori_id) ?? "-") : "-",
      satuan: x.satuan,
      harga_jual: hargaJual,
      stok_min: Number(x.stok_min) || 0,
      aktif: x.aktif !== false,
      stok: Object.fromEntries(
        daftarCabang.map((c) => [c.id, stokMap.get(x.id + "|" + c.id) ?? 0]),
      ) as Record<string, number>,
    };
    if (!lihatHpp) return dasar;
    return {
      ...dasar,
      hpp,
      margin: hargaJual > 0 ? Math.round(((hargaJual - hpp) / hargaJual) * 1000) / 10 : 0,
    };
  });

  return (
    <div className="space-y-4">
      <PageHeader
        judul="Cek Harga & Stok"
        deskripsi="Cari cepat nama barang atau SKU/kode, lihat harga jual, stok per cabang, dan status aktif."
      />
      <CekHarga
        baris={baris}
        cabang={daftarCabang}
        cabangAktif={aktif?.id ?? daftarCabang[0]?.id ?? ""}
        lihatHpp={lihatHpp}
      />
    </div>
  );
}

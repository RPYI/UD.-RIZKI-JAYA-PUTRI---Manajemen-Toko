import "server-only";

import { repo } from "@/lib/data";
import type { Hutang, PembayaranHutang, Produk } from "@/lib/types";

export interface AlertItem {
  label: string;
  href: string;
}

/** Peringatan ringkas untuk lonceng notifikasi: stok menipis + hutang jatuh tempo. */
export async function ambilAlert(cabangId?: string): Promise<AlertItem[]> {
  const r = repo();
  const [produk, stok, hutang, bayar] = await Promise.all([
    r.list<Produk>("produk"),
    r.listStok(cabangId),
    r.list<Hutang>("hutang"),
    r.list<PembayaranHutang>("pembayaran_hutang"),
  ]);

  const qty = new Map(stok.map((s) => [s.produk_id, s.qty]));
  const items: AlertItem[] = [];

  for (const p of produk) {
    if (p.aktif && (qty.get(p.id) ?? 0) <= p.stok_min) {
      items.push({ label: "Stok menipis: " + p.nama, href: "/admin/inventory" });
    }
  }

  const terbayar = new Map<string, number>();
  for (const b of bayar) terbayar.set(b.hutang_id, (terbayar.get(b.hutang_id) ?? 0) + b.jumlah);
  const batas = Date.now() + 7 * 86400000;
  for (const h of hutang) {
    const sisa = h.jumlah - (terbayar.get(h.id) ?? 0);
    if (sisa <= 0 || !h.jatuh_tempo) continue;
    if (new Date(h.jatuh_tempo).getTime() <= batas) {
      items.push({ label: "Hutang jatuh tempo: " + h.jatuh_tempo, href: "/admin/payables" });
    }
  }
  return items;
}

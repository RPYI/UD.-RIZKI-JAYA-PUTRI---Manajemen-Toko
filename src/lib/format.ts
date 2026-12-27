/** Helper format & generator bersama untuk seluruh UI dan aksi. */

/** Format nominal Rupiah tanpa desimal, contoh "Rp 68.000". */
export function rupiah(n: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(n || 0);
}

/** Format tanggal Indonesia, contoh "27 Des 2026". */
export function tanggal(iso: string | null | undefined) {
  if (!iso) return "-";
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "medium" }).format(new Date(iso));
}

/** Tanggal hari ini format YYYY-MM-DD (zona lokal). */
export function hariIni() {
  return new Date().toLocaleDateString("en-CA");
}

/** Nomor dokumen berurut: PREFIX-YYYYMMDD-0001 (INV penjualan, PO pembelian, RT retur). */
export function nomorDokumen(prefix: string, tanggalIso: string, urut: number) {
  return `${prefix}-${String(tanggalIso).replace(/-/g, "").slice(0, 8)}-${String(urut).padStart(4, "0")}`;
}

/** SKU dari nama produk + urut: "Beras 5kg" urut 7 -> "BR-0007". */
export function buatSku(nama: string, urut: number) {
  const kode = (nama || "PRD")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 2) || "PR";
  return `${kode}-${String(urut).padStart(4, "0")}`;
}

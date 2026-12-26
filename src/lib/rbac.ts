import type { Role } from "./types";

export const ROLES: Role[] = ["owner", "keuangan", "gudang", "kasir", "supervisor"];

export const ROLE_LABEL: Record<Role, string> = {
  owner: "Owner",
  keuangan: "Admin Keuangan",
  gudang: "Admin Gudang",
  kasir: "Kasir",
  supervisor: "Supervisor",
};

/** Role yang boleh lihat HPP. Kasir & supervisor tidak. */
export const CAN_SEE_COST: Role[] = ["owner", "keuangan", "gudang"];

export interface MenuItem {
  label: string;
  href: string;
  /** role yang boleh akses penuh */
  roles: Role[];
  /** role yang hanya boleh lihat (read-only) */
  readOnly?: Role[];
  /** true = laba rugi / HPP, tidak boleh untuk kasir */
  sensitif?: boolean;
}

export interface MenuGroup {
  label: string;
  items: MenuItem[];
}

export const MENU: MenuGroup[] = [
  {
    label: "Dasbor",
    items: [{ label: "Dasbor", href: "/dasbor", roles: ROLES }],
  },
  {
    label: "Transaksi",
    items: [
      { label: "Saldo Awal Piutang", href: "/transaksi/saldo-awal-piutang", roles: ["owner", "keuangan"] },
      { label: "Saldo Awal Stok", href: "/transaksi/saldo-awal-stok", roles: ["owner", "gudang"] },
      { label: "Penyesuaian Stok", href: "/transaksi/penyesuaian-stok", roles: ["owner", "gudang"] },
      { label: "Biaya Operasional", href: "/transaksi/biaya-operasional", roles: ["owner", "keuangan"] },
      { label: "Kasir (POS)", href: "/transaksi/kasir", roles: ["owner", "kasir", "supervisor"] },
    ],
  },
  {
    label: "Gudang & Stok",
    items: [
      { label: "Stok & Kartu Stok", href: "/gudang", roles: ["owner", "gudang"] },
    ],
  },
  {
    label: "Pembelian & Hutang",
    items: [
      { label: "Pembelian / Restock", href: "/pembelian", roles: ["owner", "gudang"] },
      { label: "Input Saldo Awal Hutang", href: "/pembelian/saldo-awal-hutang", roles: ["owner", "keuangan"] },
      { label: "Daftar Hutang Supplier", href: "/pembelian/hutang", roles: ["owner", "keuangan", "gudang"] },
      { label: "Retur Pembelian", href: "/pembelian/retur", roles: ["owner", "gudang"] },
    ],
  },
  {
    label: "Laporan & Keuangan",
    items: [
      { label: "Laporan Penjualan", href: "/laporan/penjualan", roles: ["owner", "keuangan", "supervisor"] },
      { label: "Rincian Barang Terjual", href: "/laporan/barang-terjual", roles: ["owner", "keuangan", "supervisor"] },
      { label: "Riwayat Stok", href: "/laporan/riwayat-stok", roles: ["owner", "gudang"] },
      { label: "Laporan Posisi Stok", href: "/laporan/posisi-stok", roles: ["owner", "gudang"] },
      { label: "Laporan Poin Reward", href: "/laporan/poin-reward", roles: ["owner", "keuangan", "supervisor"] },
      { label: "Laporan Laba Rugi", href: "/laporan/laba-rugi", roles: ["owner", "keuangan"], sensitif: true },
      { label: "Analisa Umur Piutang", href: "/laporan/umur-piutang", roles: ["owner", "keuangan"] },
      { label: "Riwayat Pembayaran", href: "/laporan/riwayat-pembayaran", roles: ["owner", "keuangan"] },
      { label: "Riwayat Bayar Hutang", href: "/laporan/riwayat-bayar-hutang", roles: ["owner", "keuangan"] },
      { label: "Rekap Harian / Tutup Kasir", href: "/laporan/tutup-kasir", roles: ["owner", "supervisor"] },
    ],
  },
  {
    label: "Master Data",
    items: [
      { label: "Kategori Produk", href: "/master/kategori-produk", roles: ["owner", "gudang"] },
      { label: "Kategori Biaya", href: "/master/kategori-biaya", roles: ["owner", "keuangan"] },
      { label: "Data Supplier", href: "/master/supplier", roles: ["owner", "gudang"] },
      { label: "Data Cabang", href: "/master/cabang", roles: ["owner"] },
      {
        label: "Data Produk",
        href: "/master/produk",
        roles: ["owner", "gudang"],
        readOnly: ["kasir", "supervisor"],
      },
      {
        label: "Data Pelanggan",
        href: "/master/pelanggan",
        roles: ["owner", "gudang"],
        readOnly: ["kasir", "supervisor"],
      },
    ],
  },
  {
    label: "Pengaturan",
    items: [
      { label: "Manajemen User", href: "/pengaturan/user", roles: ["owner"] },
      { label: "Pengaturan Aplikasi", href: "/pengaturan/aplikasi", roles: ["owner"] },
      { label: "Pengaturan Toko", href: "/pengaturan/toko", roles: ["owner"] },
    ],
  },
];

export const ALL_MENU_ITEMS = MENU.flatMap((g) => g.items);

/** Menu yang terlihat untuk role tertentu (dipakai sidebar). */
export function menuFor(role: Role): MenuGroup[] {
  return MENU.map((g) => ({
    ...g,
    items: g.items.filter(
      (i) => i.roles.includes(role) || (i.readOnly?.includes(role) ?? false),
    ),
  })).filter((g) => g.items.length > 0);
}

/** Cek akses satu path menu. */
export function canAccess(role: Role, href: string): boolean {
  const item = ALL_MENU_ITEMS.find((i) => i.href === href);
  if (!item) return false;
  return item.roles.includes(role) || (item.readOnly?.includes(role) ?? false);
}

/** true kalau role cuma boleh baca di path itu. */
export function isReadOnly(role: Role, href: string): boolean {
  const item = ALL_MENU_ITEMS.find((i) => i.href === href);
  if (!item) return false;
  return !item.roles.includes(role) && (item.readOnly?.includes(role) ?? false);
}

/** Halaman tujuan setelah login. */
export function homeFor(): string {
  return "/dasbor";
}

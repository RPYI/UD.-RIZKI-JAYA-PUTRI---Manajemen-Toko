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
    items: [{ label: "Dasbor", href: "/admin", roles: ROLES }],
  },
  {
    label: "Transaksi",
    items: [
      {
        label: "Saldo Awal Piutang",
        href: "/admin/transactions/receivables-opening",
        roles: ["owner", "keuangan"],
      },
      {
        label: "Saldo Awal Stok",
        href: "/admin/transactions/stock-opening",
        roles: ["owner", "gudang"],
      },
      {
        label: "Penyesuaian Stok",
        href: "/admin/transactions/stock-adjustments",
        roles: ["owner", "gudang"],
      },
      { label: "Biaya Operasional", href: "/admin/expenses", roles: ["owner", "keuangan"] },
      { label: "Kasir (POS)", href: "/admin/transactions/pos", roles: ["owner", "kasir", "supervisor"] },
      { label: "Cek Harga & Stok", href: "/admin/price-check", roles: ROLES },
    ],
  },
  {
    label: "Laporan & Keuangan",
    items: [
      { label: "Laporan Penjualan", href: "/admin/reports/sales", roles: ["owner", "keuangan", "supervisor"] },
      {
        label: "Rincian Barang Terjual",
        href: "/admin/reports/sold-items",
        roles: ["owner", "keuangan", "supervisor"],
      },
      { label: "Riwayat Stok", href: "/admin/reports/stock-history", roles: ["owner", "gudang"] },
      { label: "Laporan Posisi Stok", href: "/admin/reports/stock-position", roles: ["owner", "gudang"] },
      {
        label: "Laporan Poin Reward",
        href: "/admin/reports/rewards",
        roles: ["owner", "keuangan", "supervisor", "kasir"],
      },
      {
        label: "Laporan Laba Rugi",
        href: "/admin/reports/profit-loss",
        roles: ["owner", "keuangan"],
        sensitif: true,
      },
      {
        label: "Analisa Umur Piutang",
        href: "/admin/reports/receivables-aging",
        roles: ["owner", "keuangan"],
      },
      { label: "Riwayat Pembayaran", href: "/admin/reports/payments", roles: ["owner", "keuangan"] },
      {
        label: "Riwayat Bayar Hutang",
        href: "/admin/reports/payable-payments",
        roles: ["owner", "keuangan"],
      },
      { label: "Rekap Harian / Tutup Kasir", href: "/admin/reports/daily-closing", roles: ["owner", "supervisor"] },
    ],
  },
  {
    label: "Gudang & Stok",
    items: [{ label: "Gudang & Stok", href: "/admin/inventory", roles: ["owner", "gudang"] }],
  },
  {
    label: "Pembelian & Hutang",
    items: [
      { label: "Pembelian / Restock", href: "/admin/purchases", roles: ["owner", "gudang"] },
      { label: "Input Saldo Awal Hutang", href: "/admin/payables/opening", roles: ["owner", "keuangan"] },
      { label: "Daftar Hutang Supplier", href: "/admin/payables", roles: ["owner", "keuangan", "gudang"] },
      { label: "Retur Pembelian", href: "/admin/purchases/returns", roles: ["owner", "gudang"] },
    ],
  },
  {
    label: "Master Data",
    items: [
      { label: "Kategori Produk", href: "/admin/master/categories", roles: ["owner", "gudang"] },
      { label: "Kategori Biaya", href: "/admin/master/expense-categories", roles: ["owner", "keuangan"] },
      { label: "Data Supplier", href: "/admin/master/suppliers", roles: ["owner", "gudang"] },
      { label: "Data Cabang", href: "/admin/master/branches", roles: ["owner"] },
      {
        label: "Data Produk",
        href: "/admin/master/products",
        roles: ["owner", "gudang"],
        readOnly: ["kasir", "supervisor"],
      },
      {
        label: "Data Pelanggan",
        href: "/admin/master/customers",
        roles: ["owner", "gudang"],
        readOnly: ["kasir", "supervisor"],
      },
    ],
  },
  {
    label: "Pengaturan",
    items: [
      { label: "Manajemen User", href: "/admin/settings/users", roles: ["owner"] },
      { label: "Pengaturan Aplikasi", href: "/admin/settings/app", roles: ["owner"] },
      { label: "Pengaturan Toko", href: "/admin/settings/store", roles: ["owner"] },
    ],
  },
];

export const ALL_MENU_ITEMS = MENU.flatMap((g) => g.items);

const memoMenu = new Map<Role, MenuGroup[]>();

/** Menu yang terlihat untuk role tertentu (dipakai sidebar). Hasil di-memoize per role. */
export function menuFor(role: Role): MenuGroup[] {
  const ada = memoMenu.get(role);
  if (ada) return ada;
  const hasil = MENU.map((g) => ({
    ...g,
    items: g.items.filter(
      (i) => i.roles.includes(role) || (i.readOnly?.includes(role) ?? false),
    ),
  })).filter((g) => g.items.length > 0);
  memoMenu.set(role, hasil);
  return hasil;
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
  return "/admin";
}

/** Role yang boleh melihat HPP / harga beli / margin (kasir & supervisor tidak). */
export function canViewCost(role: Role): boolean {
  return CAN_SEE_COST.includes(role);
}

/** Alias semantik untuk guard rute: apakah role boleh membuka path ini. */
export function canAccessRoute(role: Role, href: string): boolean {
  return canAccess(role, href);
}

/** Rute utama tiap role setelah login (dipakai halaman 403 & redirect). */
export function defaultRouteForRole(role: Role): string {
  return role === "kasir" ? "/admin/transactions/pos" : "/admin";
}

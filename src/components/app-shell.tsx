"use client";

import { useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Bell,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Database,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu as MenuIcon,
  ReceiptText,
  Search,
  Settings,
  Store,
  Truck,
  Warehouse,
  Wifi,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { logout, pilihCabangForm } from "@/lib/actions/auth";
import type { AlertItem } from "@/lib/alert";
import { Toaster } from "@/components/toast";
import { JamTopbar } from "@/components/jam-topbar";
import type { MenuGroup } from "@/lib/rbac";
import { ROLE_LABEL } from "@/lib/rbac";
import type { Cabang, Role } from "@/lib/types";
import { cn } from "@/lib/utils";

const IKON: Record<string, React.ComponentType<{ className?: string }>> = {
  Dasbor: LayoutDashboard,
  Transaksi: ReceiptText,
  "Gudang & Stok": Warehouse,
  "Pembelian & Hutang": Truck,
  "Laporan & Keuangan": BarChart3,
  "Master Data": Database,
  Pengaturan: Settings,
};

const KELOMPOK_GRADASI = "bg-linear-to-b from-brand via-brand-deep to-brand-ink";

/** Cari grup + label menu untuk path aktif; dipakai untuk breadcrumb dan judul topbar. */
function jejakMenu(menu: MenuGroup[], pathname: string) {
  // cocokkan href terpanjang supaya "/admin" (Dasbor) tidak menang atas sub-route
  let cocok: { grup: string; label: string } | null = null;
  let panjang = -1;
  for (const g of menu) {
    for (const i of g.items) {
      const pas = pathname === i.href || pathname.startsWith(i.href + "/");
      if (pas && i.href.length > panjang) {
        panjang = i.href.length;
        cocok = { grup: g.label, label: i.label };
      }
    }
  }
  return cocok ?? { grup: "", label: "UD. RIZKI JAYA PUTRI" };
}

/** Tombol keluar: kasih status pending supaya tidak dikira tidak bereaksi. */
function TombolKeluar() {
  const { pending } = useFormStatus();
  return (
    <Button
      variant="ghost"
      size="icon"
      type="submit"
      disabled={pending}
      aria-busy={pending}
      aria-label={pending ? "Sedang keluar" : "Keluar"}
      title={pending ? "Sedang keluar..." : "Keluar"}
      className="inline-flex size-9 shrink-0 items-center justify-center text-slate-500 hover:bg-red-50 hover:text-accent-strong max-lg:text-white max-lg:hover:bg-white/10 disabled:opacity-70"
    >
      {pending ? <Loader2 className="animate-spin" /> : <LogOut />}
    </Button>
  );
}

export function AppShell({
  nama,
  role,
  menu,
  cabangList,
  cabangAktif,
  alert,
  tanggal,
  mode,
  children,
}: {
  nama: string;
  role: Role;
  menu: MenuGroup[];
  cabangList: Cabang[];
  cabangAktif: Cabang | null;
  alert: AlertItem[];
  tanggal: string;
  mode: "local" | "supabase";
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [lipat, setLipat] = useState(false);
  const [bukaHp, setBukaHp] = useState(false);
  const [bukaNotif, setBukaNotif] = useState(false);
  const [notifDibaca, setNotifDibaca] = useState(() => {
    try {
      return (
        typeof window !== "undefined" &&
        sessionStorage.getItem("notif_dibaca") === String(alert.length)
      );
    } catch {
      return false;
    }
  });
  const jumlahNotif = notifDibaca ? 0 : alert.length;
  const [tutup, setTutup] = useState<Record<string, boolean>>(() => {
    // grup panjang (mis. Laporan & Keuangan) default terlipat supaya menu ringkas
    const awal: Record<string, boolean> = {};
    for (const g of menu) if (g.items.length > 5) awal[g.label] = true;
    return awal;
  });
  const jejak = jejakMenu(menu, pathname);
  // bottom nav mobile: hanya rute yang boleh diakses role ini
  const hrefTerbuka = new Set(menu.flatMap((g) => g.items.map((i) => i.href)));
  const navBawah = [
    { href: "/admin", label: "Dasbor", ikon: LayoutDashboard },
    { href: "/admin/transactions/pos", label: "POS", ikon: ReceiptText },
    { href: "/admin/price-check", label: "Cek Harga", ikon: Search },
    { href: "/admin/reports/sales", label: "Laporan", ikon: BarChart3 },
  ].filter((n) => hrefTerbuka.has(n.href));

  function tandaiDibaca() {
    setNotifDibaca(true);
    try {
      sessionStorage.setItem("notif_dibaca", String(alert.length));
    } catch {
      // abaikan
    }
  }

  // Esc menutup drawer / notifikasi
  useEffect(() => {
    function tekan(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setBukaHp(false);
        setBukaNotif(false);
      }
    }
    window.addEventListener("keydown", tekan);
    return () => window.removeEventListener("keydown", tekan);
  }, []);

  const sidebar = (
    <nav aria-label="Menu utama" className="scrollbar-tipis flex flex-1 flex-col gap-3 overflow-y-auto px-3 pb-20 pt-4">
      {menu.map((g) => {
        const Ikon = IKON[g.label] ?? Database;
        const adaAktif = g.items.some(
          (i) => pathname === i.href || pathname.startsWith(i.href + "/"),
        );
        const terlipat = Boolean(tutup[g.label]) && !adaAktif;
        return (
          <div key={g.label} className="space-y-0.5">
            {!lipat && (
              <button
                type="button"
                onClick={() => setTutup((v) => ({ ...v, [g.label]: !v[g.label] }))}
                aria-expanded={!terlipat}
                className="flex w-full items-center gap-1.5 rounded-md px-2 pb-1 pt-0.5 text-left text-[11px] font-semibold uppercase tracking-wide text-blue-100/80 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
              >
                <Ikon className="size-3 shrink-0" />
                <span className="min-w-0 flex-1 truncate">{g.label}</span>
                <ChevronDown
                  className={cn("size-3 shrink-0 transition-transform", terlipat && "-rotate-90")}
                />
              </button>
            )}
            {(lipat || !terlipat) &&
              g.items.map((i) => {
              const aktif = pathname === i.href || pathname.startsWith(i.href + "/");
              return (
                <Link
                  key={i.href}
                  href={i.href}
                  onClick={() => setBukaHp(false)}
                  aria-current={aktif ? "page" : undefined}
                  className={cn(
                    "group relative flex min-h-9 items-center gap-2 rounded-lg px-2.5 py-2 text-sm transition-colors",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70",
                    aktif
                      ? "bg-surface/15 font-medium text-white shadow-sm"
                      : "text-blue-100/85 hover:bg-surface/10 hover:text-white",
                    lipat && "justify-center",
                  )}
                >
                  {aktif && (
                    <span className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r bg-accent-strong" />
                  )}
                  <Ikon className="size-4 shrink-0" />
                  {!lipat && (
                    <span className="truncate" title={i.label}>
                      {i.label}
                    </span>
                  )}
                  {lipat && (
                    <span className="pointer-events-none absolute left-full z-50 ml-2 hidden whitespace-nowrap rounded-md bg-slate-900 px-2 py-1 text-xs text-white shadow-lg group-hover:block">
                      {i.label}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        );
      })}
    </nav>
  );

  const kepalaSidebar = (
    <div className="flex h-16 items-center justify-between gap-2 px-3">
      <Link href="/admin" className="flex min-w-0 items-center gap-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-surface/15 text-white">
          <Store className="size-4" />
        </span>
        {!lipat && (
          <span className="truncate text-[13px] font-semibold tracking-tight text-white">
            UD. RIZKI JAYA PUTRI
          </span>
        )}
      </Link>
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setLipat((v) => !v)}
        aria-label={lipat ? "Lebarkan sidebar" : "Lipat sidebar"}
        aria-pressed={lipat}
        className="hidden text-blue-100 hover:bg-surface/10 hover:text-white lg:inline-flex"
      >
        {lipat ? <ChevronRight /> : <ChevronLeft />}
      </Button>
    </div>
  );

  return (
    <div className="flex min-h-dvh w-full max-w-full overflow-x-clip bg-canvas text-ink">
      {/* sidebar desktop */}
      <aside
        className={cn(
          "no-print sticky top-0 hidden h-screen shrink-0 flex-col transition-[width] duration-200 lg:flex",
          KELOMPOK_GRADASI,
          lipat ? "w-16" : "w-64",
        )}
      >
        {kepalaSidebar}
        {sidebar}
        <p className="px-3 pb-4 pt-2 text-[10px] text-blue-200/70">
          {lipat ? "v1" : "Panel internal - v1"}
        </p>
      </aside>

      {/* drawer mobile */}
      {bukaHp && (
        <div className="no-print fixed inset-0 z-40 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Menu navigasi">
          <div className={cn("flex w-64 flex-col shadow-xl", KELOMPOK_GRADASI)}>
            <div className="flex h-16 items-center justify-between gap-2 px-3">
              <div className="min-w-0">
                <p className="truncate text-[13px] font-semibold text-white">UD. RIZKI JAYA PUTRI</p>
                <p className="mt-0.5 flex min-w-0 items-center gap-1.5 text-[11px] text-blue-100">
                  <span className="truncate" title={nama}>{nama}</span>
                  <span className="shrink-0 rounded-md bg-surface/20 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                    {ROLE_LABEL[role]}
                  </span>
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setBukaHp(false)}
                aria-label="Tutup menu"
                className="text-blue-100 hover:bg-surface/10 hover:text-white"
              >
                <X />
              </Button>
            </div>
            {sidebar}
          </div>
          <button
            className="flex-1 bg-slate-900/40"
            aria-label="Tutup menu"
            onClick={() => setBukaHp(false)}
          />
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-30 flex h-16 items-center gap-2 border-b border-line bg-surface/95 px-4 sm:gap-3 backdrop-blur max-lg:border-brand-ink/40 max-lg:bg-linear-to-r max-lg:from-brand max-lg:to-brand-ink max-lg:text-white">
          <Button
            variant="ghost"
            size="icon"
            className="inline-flex size-9 shrink-0 items-center justify-center text-slate-700 max-lg:text-white max-lg:hover:bg-white/10 lg:hidden"
            onClick={() => setBukaHp(true)}
            aria-label="Buka menu"
          >
            <MenuIcon />
          </Button>

          <div className="min-w-0 flex-1 sm:flex-none">
            <nav aria-label="Breadcrumb" className="hidden items-center gap-1 text-[11px] sm:flex text-ink-muted max-lg:text-blue-100">
              <Link href="/admin" className="hover:text-brand max-lg:text-blue-100 max-lg:hover:text-white">
                Beranda
              </Link>
              {jejak.grup && jejak.grup !== jejak.label && (
                <>
                  <span aria-hidden>/</span>
                  <span className="truncate">{jejak.grup}</span>
                </>
              )}
              {jejak.label !== "Dasbor" && (
                <>
                  <span aria-hidden>/</span>
                  <span className="truncate font-medium text-slate-700 max-lg:text-white">{jejak.label}</span>
                </>
              )}
            </nav>
            <h1 className="truncate text-sm font-semibold text-slate-900 max-lg:text-white sm:text-base">{jejak.label}</h1>
          </div>

          <div className="ml-auto flex items-center gap-1.5 sm:gap-2.5">
            <div className="hidden items-center gap-2.5 whitespace-nowrap text-[11px] text-ink-muted xl:flex">
              <span
                className={cn(
                  "flex items-center gap-1 rounded-full px-2 py-0.5 font-medium",
                  mode === "local" ? "bg-emerald-50 text-ok" : "bg-blue-50 text-brand",
                )}
                title={mode === "local" ? "Data tersimpan di server lokal (.data/db.json)" : "Data di Supabase"}
              >
                <Wifi className="size-3" /> {mode === "local" ? "LOCAL" : "SUPABASE"}
              </span>
              <span className="hidden xl:inline">{tanggal}</span>
              <JamTopbar />
            </div>

            {/* pintasan cek harga & stok */}
            <Link
              href="/admin/price-check"
              aria-label="Cek Harga & Stok"
              title="Cek Harga & Stok"
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-slate-600 hover:bg-blue-50 hover:text-brand max-lg:text-white max-lg:hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
            >
              <Search className="size-4" />
            </Link>

            {/* notifikasi */}
            <div className="relative">
              <button
                type="button"
                aria-label={"Notifikasi" + (jumlahNotif ? " (" + jumlahNotif + ")" : "")}
                aria-expanded={bukaNotif}
                onClick={() => setBukaNotif((v) => !v)}
                className="relative inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-slate-700 hover:bg-blue-50 hover:text-brand max-lg:text-white max-lg:hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
              >
                <Bell className="size-[18px]" strokeWidth={2} />
                {jumlahNotif > 0 && (
                  <span className="pointer-events-none absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent-strong px-1 text-[10px] font-semibold leading-none text-white">
                    {jumlahNotif > 9 ? "9+" : jumlahNotif}
                  </span>
                )}
              </button>
              {bukaNotif && (
                <div className="absolute right-0 top-11 z-40 w-80 rounded-xl border border-line bg-surface p-2 shadow-lg max-lg:fixed max-lg:inset-x-3 max-lg:top-16 max-lg:w-auto">
                  <div className="flex items-center justify-between gap-2 px-2 py-1">
                    <p className="text-xs font-semibold text-ink-muted">Notifikasi</p>
                    {alert.length > 0 && (
                      <button
                        type="button"
                        onClick={tandaiDibaca}
                        disabled={notifDibaca}
                        className="text-[11px] font-medium text-brand hover:underline disabled:text-ink-muted disabled:no-underline"
                      >
                        Tandai semua dibaca
                      </button>
                    )}
                  </div>
                  {alert.length === 0 ? (
                    <p className="px-2 py-2 text-sm text-ink-muted">Tidak ada peringatan.</p>
                  ) : (
                    <ul className="max-h-72 overflow-y-auto">
                      {alert.slice(0, 8).map((a, idx) => (
                        <li key={idx}>
                          <Link
                            href={a.href}
                            onClick={() => setBukaNotif(false)}
                            className={
                              "flex items-center gap-2 rounded-md px-2 py-2 text-sm hover:bg-slate-100 " +
                              (notifDibaca ? "text-ink-muted" : "text-slate-700")
                            }
                          >
                            <span
                              aria-hidden
                              className={
                                "size-1.5 shrink-0 rounded-full " +
                                (notifDibaca ? "bg-line" : "bg-accent-strong")
                              }
                            />
                            <span className="min-w-0 flex-1 truncate" title={a.label}>
                              {a.label}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            {cabangList.length > 0 && (
              <form action={pilihCabangForm} className="hidden sm:block">
                <select
                  name="cabang_id"
                  defaultValue={cabangAktif?.id}
                  onChange={(e) => e.currentTarget.form?.requestSubmit()}
                  className="h-9 rounded-lg border border-line bg-slate-50 px-2.5 text-xs font-medium text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
                  aria-label="Cabang aktif"
                >
                  {cabangList.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nama}
                    </option>
                  ))}
                </select>
              </form>
            )}

            <div className="hidden min-w-0 items-center gap-2 whitespace-nowrap md:flex">
              <span
                aria-hidden
                className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand text-xs font-semibold text-white"
              >
                {(nama || "?").trim().charAt(0).toUpperCase()}
              </span>
              <span className="max-w-40 truncate text-xs font-medium text-slate-900" title={nama}>
                {nama}
              </span>
              <Badge className="shrink-0 bg-blue-50 text-[10px] text-brand hover:bg-blue-50">
                {ROLE_LABEL[role]}
              </Badge>
            </div>
            <form action={logout} className="sm:ml-1 sm:border-l sm:border-line sm:pl-2">
              <TombolKeluar />
            </form>
          </div>
        </header>

        <main className="min-w-0 w-full max-w-full flex-1 p-4 pb-24 md:p-6 lg:pb-6">{children}</main>
      </div>
      <Toaster />

      {/* bottom navigation mobile */}
      {navBawah.length > 0 && (
        <nav
          aria-label="Navigasi cepat"
          className="no-print fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-1px_0_0_var(--color-line)] backdrop-blur lg:hidden"
        >
          {navBawah.map((n) => {
            const aktif = pathname === n.href || pathname.startsWith(n.href + "/");
            const Ikon = n.ikon;
            return (
              <Link
                key={n.href}
                href={n.href}
                aria-current={aktif ? "page" : undefined}
                className={
                  "flex h-16 flex-1 flex-col items-center justify-center gap-0.5 text-[10px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 " +
                  (aktif ? "text-brand" : "text-slate-500")
                }
              >
                <Ikon className="size-5" />
                {n.label}
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setBukaHp(true)}
            aria-label="Buka menu lengkap"
            className="flex h-16 flex-1 flex-col items-center justify-center gap-0.5 text-[10px] font-medium text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
          >
            <MenuIcon className="size-5" />
            Menu
          </button>
        </nav>
      )}
    </div>
  );
}

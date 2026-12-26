"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Database,
  LayoutDashboard,
  LogOut,
  Menu as MenuIcon,
  ReceiptText,
  Settings,
  Truck,
  Warehouse,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { logout, pilihCabangForm } from "@/lib/actions/auth";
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

function labelAktif(menu: MenuGroup[], pathname: string) {
  for (const g of menu) {
    for (const i of g.items) if (pathname === i.href) return i.label;
  }
  return "Toko Syad";
}

export function AppShell({
  nama,
  role,
  menu,
  cabangList,
  cabangAktif,
  children,
}: {
  nama: string;
  role: Role;
  menu: MenuGroup[];
  cabangList: Cabang[];
  cabangAktif: Cabang | null;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [lipat, setLipat] = useState(false);
  const [bukaHp, setBukaHp] = useState(false);

  const sidebar = (
    <nav className="flex flex-1 flex-col gap-4 overflow-y-auto px-3 py-4">
      {menu.map((g) => {
        const Ikon = IKON[g.label] ?? Database;
        return (
          <div key={g.label} className="space-y-1">
            {!lipat && (
              <p className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                {g.label}
              </p>
            )}
            {g.items.map((i) => {
              const aktif = pathname === i.href;
              return (
                <Link
                  key={i.href}
                  href={i.href}
                  onClick={() => setBukaHp(false)}
                  title={i.label}
                  className={cn(
                    "flex items-center gap-2 rounded-md px-2 py-2 text-sm transition-colors",
                    aktif
                      ? "bg-blue-50 font-medium text-blue-700"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
                    lipat && "justify-center",
                  )}
                >
                  <Ikon className="size-4 shrink-0" />
                  {!lipat && <span className="truncate">{i.label}</span>}
                </Link>
              );
            })}
          </div>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* sidebar desktop */}
      <aside
        className={cn(
          "hidden shrink-0 flex-col border-r border-slate-200 bg-white md:flex",
          lipat ? "w-16" : "w-64",
        )}
      >
        <div className="flex h-14 items-center justify-between border-b border-slate-200 px-3">
          {!lipat && <span className="font-semibold text-slate-900">Toko Syad</span>}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setLipat((v) => !v)}
            aria-label={lipat ? "Lebarkan sidebar" : "Lipat sidebar"}
          >
            {lipat ? <ChevronRight /> : <ChevronLeft />}
          </Button>
        </div>
        {sidebar}
      </aside>

      {/* drawer mobile */}
      {bukaHp && (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <div className="flex w-64 flex-col bg-white shadow-xl">
            <div className="flex h-14 items-center justify-between border-b border-slate-200 px-3">
              <span className="font-semibold text-slate-900">Toko Syad</span>
              <Button variant="ghost" size="icon" onClick={() => setBukaHp(false)} aria-label="Tutup menu">
                <X />
              </Button>
            </div>
            {sidebar}
          </div>
          <button
            className="flex-1 bg-slate-900/30"
            aria-label="Tutup menu"
            onClick={() => setBukaHp(false)}
          />
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center gap-3 border-b border-slate-200 bg-white px-4">
          <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setBukaHp(true)} aria-label="Buka menu">
            <MenuIcon />
          </Button>
          <h2 className="truncate text-sm font-medium text-slate-700">
            {labelAktif(menu, pathname)}
          </h2>

          <div className="ml-auto flex items-center gap-3">
            {cabangList.length > 0 && (
              <form action={pilihCabangForm} className="hidden sm:block">
                <select
                  name="cabang_id"
                  defaultValue={cabangAktif?.id}
                  onChange={(e) => e.currentTarget.form?.requestSubmit()}
                  className="h-8 rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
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
            <div className="hidden text-right sm:block">
              <p className="text-xs font-medium text-slate-900">{nama}</p>
              <p className="text-[11px] text-slate-500">{ROLE_LABEL[role]}</p>
            </div>
            <Badge className="sm:hidden">{ROLE_LABEL[role]}</Badge>
            <form action={logout}>
              <Button variant="ghost" size="icon" type="submit" aria-label="Keluar">
                <LogOut />
              </Button>
            </form>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}

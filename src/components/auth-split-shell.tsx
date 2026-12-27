import type { ReactNode } from "react";

/**
 * Kerangka kartu login split-card: panel kiri biru gradasi (form),
 * panel kanan branding. Slot `demoSwitcher` hanya diisi saat mode local
 * sehingga tidak menggeser proporsi kartu utama.
 */
export function AuthSplitShell({
  kiri,
  kanan,
  demoSwitcher,
}: {
  kiri: ReactNode;
  kanan: ReactNode;
  demoSwitcher?: ReactNode;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas p-4">
      <div className="w-full max-w-4xl space-y-4">
        <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-lg shadow-slate-200/60">
          <div className="grid md:grid-cols-2">
            <div className="bg-linear-to-br from-brand via-brand-deep to-brand-ink p-7 text-white sm:p-9">
              {kiri}
            </div>
            <div className="flex flex-col justify-center gap-4 bg-surface p-7 sm:p-9">{kanan}</div>
          </div>
        </div>
        {demoSwitcher}
      </div>
    </main>
  );
}

import { ringkas } from "./ringkas";
import { rupiah } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function DasborPage() {
  const { kartu, grafik } = await ringkas();
  const max = Math.max(...grafik.map((g) => g.total), 0);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold text-slate-900">Dasbor</h1>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kartu.map((k) => (
          <div key={k.label} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs text-slate-500">{k.label}</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900">{k.nilai}</p>
            {k.catatan && <p className="mt-1 text-xs text-slate-400">{k.catatan}</p>}
          </div>
        ))}
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-baseline justify-between">
          <h2 className="text-sm font-medium text-slate-700">Grafik Penjualan 7 Hari</h2>
          <span className="text-xs text-slate-400">total omzet per hari</span>
        </div>

        <div className="mt-4 flex h-44 items-end gap-2 sm:gap-4">
          {grafik.map((g) => {
            const tinggi = max > 0 ? Math.max((g.total / max) * 100, 3) : 0;
            return (
              <div key={g.tgl} className="flex flex-1 flex-col items-center gap-1">
                <span className="text-[10px] text-slate-400">
                  {g.total > 0 ? rupiah(g.total) : ""}
                </span>
                <div className="flex h-32 w-full items-end">
                  {max > 0 ? (
                    <div
                      className="w-full rounded-t bg-blue-500/80"
                      style={{ height: `${tinggi}%` }}
                      title={`${g.label}: ${rupiah(g.total)}`}
                    />
                  ) : (
                    <div className="h-1.5 w-full rounded-t border border-dashed border-slate-300" />
                  )}
                </div>
                <span className="text-[10px] text-slate-500">{g.label}</span>
              </div>
            );
          })}
        </div>

        {max === 0 && (
          <p className="mt-2 text-center text-xs text-slate-400">
            Belum ada penjualan 7 hari terakhir. Grafik akan terisi setelah transaksi kasir masuk.
          </p>
        )}
      </section>
    </div>
  );
}

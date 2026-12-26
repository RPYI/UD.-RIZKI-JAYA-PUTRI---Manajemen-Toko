import Link from "next/link";
import { dataMode } from "@/lib/data";

export default function Home() {
  const mode = dataMode();
  return (
    <main className="flex flex-1 items-center justify-center p-8">
      <div className="max-w-md space-y-3 rounded-xl border bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-semibold text-slate-900">Toko Syad</h1>
        <p className="text-sm text-slate-600">
          Aplikasi manajemen toko, gudang, kasir, dan keuangan. Tahap 1 selesai:
          struktur, skema SQL + RLS, dan data layer.
        </p>
        <p className="text-sm text-slate-600">
          Mode data aktif: <span className="font-mono font-semibold">{mode}</span>
        </p>
        <Link
          href="/api/health"
          className="inline-block text-sm font-medium text-blue-600 hover:underline"
        >
          Cek /api/health
        </Link>
      </div>
    </main>
  );
}

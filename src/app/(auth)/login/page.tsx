import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import { LogIn, Store } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { loginPassword, loginSebagai } from "@/lib/actions/auth";
import { COOKIE_SESI } from "@/lib/auth";
import { dataMode, repo } from "@/lib/data";
import { ROLE_LABEL } from "@/lib/rbac";
import type { Profile } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; lupa?: string }>;
}) {
  const { error, lupa } = await searchParams;
  const mode = dataMode();
  if (mode === "local" && (await cookies()).get(COOKIE_SESI)?.value) redirect("/admin");

  const akun = mode === "local" ? await repo().list<Profile>("profiles") : [];
  const demo = akun.filter((a) => a.aktif);

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
      <div className="w-full max-w-4xl space-y-4">
        <Card className="overflow-hidden border-slate-200 p-0 shadow-lg shadow-slate-200/60">
          <div className="grid md:grid-cols-2">
            {/* panel kiri: biru gradasi + form */}
            <div className="bg-linear-to-br from-blue-700 via-blue-800 to-indigo-950 p-7 text-white sm:p-9">
              <p className="text-xs font-medium uppercase tracking-widest text-blue-200">
                Panel Internal
              </p>
              <h1 className="mt-1 text-2xl font-semibold">Masuk ke Akun</h1>
              <p className="mt-1 text-sm text-blue-100">
                {mode === "local"
                  ? "Pakai akun demo di bawah, atau email + password seed."
                  : "Masuk dengan akun yang dibuat admin di Supabase Auth."}
              </p>

              {error && (
                <p className="mt-4 rounded-md bg-red-500/20 px-3 py-2 text-sm text-red-100 ring-1 ring-red-400/40">
                  Email atau password salah.
                </p>
              )}
              {lupa && (
                <p className="mt-4 rounded-md bg-white/10 px-3 py-2 text-sm text-blue-50 ring-1 ring-white/20">
                  Lupa password: hubungi Owner untuk reset password akun kamu.
                </p>
              )}

              <form action={loginPassword} className="mt-6 space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="email" className="text-blue-50">
                    Email
                  </Label>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    placeholder="nama@rizkijayaputri.id"
                    required
                    className="border-white/20 bg-white/10 text-white placeholder:text-blue-200/70 focus-visible:ring-white/50"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="password" className="text-blue-50">
                    Password
                  </Label>
                  <Input
                    id="password"
                    name="password"
                    type="password"
                    required
                    className="border-white/20 bg-white/10 text-white focus-visible:ring-white/50"
                  />
                </div>
                <button
                  type="submit"
                  className="flex h-10 w-full items-center justify-center gap-2 rounded-md bg-red-600 text-sm font-medium text-white shadow-sm transition-colors hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                >
                  <LogIn className="size-4" /> Masuk
                </button>
                <div className="flex items-center justify-between text-xs text-blue-100">
                  <Link href="/login?lupa=1" className="underline underline-offset-2 hover:text-white">
                    Lupa password?
                  </Link>
                  <span className="font-mono">mode: {mode}</span>
                </div>
              </form>
            </div>

            {/* panel kanan: branding + ilustrasi */}
            <div className="flex flex-col justify-center gap-4 bg-white p-7 sm:p-9">
              <div className="flex items-center gap-3">
                <span className="flex size-11 items-center justify-center rounded-xl bg-linear-to-br from-blue-600 to-indigo-700 text-white shadow-md shadow-blue-200">
                  <Store className="size-6" />
                </span>
                <div>
                  <h2 className="text-xl font-semibold tracking-tight text-slate-900">UD. RIZKI JAYA PUTRI</h2>
                  <p className="text-xs text-slate-500">Manajemen Toko - Gudang - Kasir - Keuangan</p>
                </div>
              </div>
              <p className="text-sm leading-relaxed text-slate-600">
                Satu panel untuk penjualan harian, stok per cabang, hutang supplier, piutang
                pelanggan, dan laporan keuangan.
              </p>

              {/* ilustrasi grafik bersih */}
              <svg viewBox="0 0 320 140" className="w-full" role="img" aria-label="Ilustrasi grafik penjualan">
                <defs>
                  <linearGradient id="lg-bar" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2563eb" />
                    <stop offset="100%" stopColor="#1e3a8a" />
                  </linearGradient>
                </defs>
                <rect x="0" y="0" width="320" height="140" rx="12" fill="#f1f5f9" />
                <g fill="url(#lg-bar)">
                  <rect x="28" y="86" width="22" height="34" rx="4" />
                  <rect x="66" y="66" width="22" height="54" rx="4" />
                  <rect x="104" y="78" width="22" height="42" rx="4" />
                  <rect x="142" y="48" width="22" height="72" rx="4" />
                  <rect x="180" y="60" width="22" height="60" rx="4" />
                  <rect x="218" y="34" width="22" height="86" rx="4" />
                  <rect x="256" y="52" width="22" height="68" rx="4" />
                </g>
                <path d="M39 74 L77 54 L115 66 L153 36 L191 48 L229 22 L267 40" fill="none" stroke="#ef4444" strokeWidth="2.5" strokeLinecap="round" />
                <circle cx="229" cy="22" r="4" fill="#ef4444" />
                <line x1="20" y1="120" x2="300" y2="120" stroke="#cbd5e1" strokeWidth="1.5" />
              </svg>

              <div className="flex flex-wrap gap-2 text-xs text-slate-500">
                <span className="rounded-full bg-slate-100 px-3 py-1">Local-first</span>
                <span className="rounded-full bg-slate-100 px-3 py-1">Siap Supabase</span>
                <span className="rounded-full bg-slate-100 px-3 py-1">5 role akses</span>
              </div>
            </div>
          </div>
        </Card>

        {demo.length > 0 && (
          <Card className="border-slate-200 shadow-sm">
            <CardHeader>
              <CardTitle className="text-sm">Quick Demo Login (5 Role)</CardTitle>
              <CardDescription>Mode lokal. Password semua akun demo: demo123</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {demo.map((a) => (
                <form key={a.id} action={loginSebagai.bind(null, a.id)}>
                  <button
                    type="submit"
                    className="flex w-full items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-left text-sm transition-colors hover:border-blue-300 hover:bg-blue-50"
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-slate-800">{a.nama}</span>
                      <span className="block truncate text-xs text-slate-500">{a.email}</span>
                    </span>
                    <Badge variant="secondary">{ROLE_LABEL[a.role]}</Badge>
                  </button>
                </form>
              ))}
            </CardContent>
          </Card>
        )}
      </div>
    </main>
  );
}

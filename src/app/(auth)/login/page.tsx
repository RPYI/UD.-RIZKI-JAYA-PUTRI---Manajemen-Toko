import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Store } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { AuthSplitShell } from "@/components/auth-split-shell";
import { LoginForm } from "@/components/login-form";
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

  const kiri = (
    <>
      <p className="text-xs font-medium uppercase tracking-widest text-blue-200">Panel Internal</p>
      <h1 className="mt-1 text-2xl font-semibold">Masuk ke Akun</h1>
      <p className="mt-1 text-sm text-blue-100">
        {mode === "local"
          ? "Pakai akun demo di bawah, atau email + password seed."
          : "Masuk dengan akun yang dibuat Owner di Supabase Auth."}
      </p>

      {error && (
        <p
          role="alert"
          className="mt-4 rounded-md bg-accent-strong/25 px-3 py-2 text-sm text-white ring-1 ring-white/40"
        >
          {mode === "local"
            ? "Email atau password salah."
            : "Login gagal. Pastikan akun sudah dibuat Owner di Supabase Auth dan password benar."}
        </p>
      )}
      {lupa && (
        <p className="mt-4 rounded-md bg-surface/10 px-3 py-2 text-sm text-blue-50 ring-1 ring-white/20">
          Lupa password: hubungi Owner untuk reset password akun kamu.
        </p>
      )}

      <LoginForm aksi={loginPassword} />
      <div className="mt-3 flex items-center justify-between text-xs text-blue-100">
        <Link href="/login?lupa=1" className="underline underline-offset-2 hover:text-white">
          Lupa password?
        </Link>
        <span className="font-mono uppercase">mode: {mode}</span>
      </div>
    </>
  );

  const kanan = (
    <>
      <div className="flex items-center gap-3">
        <span className="flex size-11 items-center justify-center rounded-xl bg-linear-to-br from-brand to-brand-ink text-white shadow-md shadow-blue-200">
          <Store className="size-6" />
        </span>
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">UD. RIZKI JAYA PUTRI</h2>
          <p className="text-xs text-slate-500">Manajemen Toko - Gudang - Kasir - Keuangan</p>
        </div>
      </div>
      <p className="text-sm leading-relaxed text-slate-600">
        Satu panel untuk penjualan harian, stok per cabang, hutang supplier, piutang pelanggan, dan
        laporan keuangan.
      </p>

      <svg viewBox="0 0 320 140" className="w-full" role="img" aria-label="Ilustrasi grafik penjualan">
        <defs>
          <linearGradient id="lg-bar" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-brand)" />
            <stop offset="100%" stopColor="var(--color-brand-ink)" />
          </linearGradient>
        </defs>
        <rect x="0" y="0" width="320" height="140" rx="12" fill="var(--color-line)" />
        <g fill="url(#lg-bar)">
          <rect x="28" y="86" width="22" height="34" rx="4" />
          <rect x="66" y="66" width="22" height="54" rx="4" />
          <rect x="104" y="78" width="22" height="42" rx="4" />
          <rect x="142" y="48" width="22" height="72" rx="4" />
          <rect x="180" y="60" width="22" height="60" rx="4" />
          <rect x="218" y="34" width="22" height="86" rx="4" />
          <rect x="256" y="52" width="22" height="68" rx="4" />
        </g>
        <path
          d="M39 74 L77 54 L115 66 L153 36 L191 48 L229 22 L267 40"
          fill="none"
          stroke="var(--color-accent-strong)"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <circle cx="229" cy="22" r="4" fill="var(--color-accent-strong)" />
        <line x1="20" y1="120" x2="300" y2="120" stroke="var(--color-ink-muted)" strokeWidth="1.5" />
      </svg>

      <div className="flex flex-wrap gap-2 text-xs text-slate-500">
        <span className="rounded-full bg-slate-100 px-3 py-1">Local-first</span>
        <span className="rounded-full bg-slate-100 px-3 py-1">Siap Supabase</span>
        <span className="rounded-full bg-slate-100 px-3 py-1">5 role akses</span>
      </div>
    </>
  );

  const demoSwitcher =
    demo.length > 0 ? (
      <section
        aria-label="Quick Demo Login 5 Role"
        className="rounded-xl border border-line bg-surface p-4 shadow-sm"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-1">
          <h3 className="text-sm font-semibold text-slate-900">Quick Demo Login (5 Role)</h3>
          <p className="text-[11px] text-ink-muted">Mode lokal. Password semua akun demo: demo123</p>
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
          {demo.map((a) => (
            <form key={a.id} action={loginSebagai.bind(null, a.id)}>
              <button
                type="submit"
                className="flex h-full w-full items-center justify-between gap-2 rounded-lg border border-line bg-surface px-3 py-2 text-left text-sm transition-colors hover:border-brand/40 hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
              >
                <span className="min-w-0">
                  <span className="block truncate font-medium text-slate-800">{a.nama}</span>
                  <span className="block truncate text-xs text-slate-500">{a.email}</span>
                </span>
                <Badge variant="secondary">{ROLE_LABEL[a.role]}</Badge>
              </button>
            </form>
          ))}
        </div>
      </section>
    ) : null;

  return <AuthSplitShell kiri={kiri} kanan={kanan} demoSwitcher={demoSwitcher} />;
}

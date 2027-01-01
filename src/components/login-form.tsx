"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { Eye, EyeOff, Loader2, LogIn } from "lucide-react";

/** Tombol submit dengan status pending (server action butuh 1-3 detik). */
function TombolMasuk() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-accent-strong text-sm font-semibold text-white shadow-sm transition-colors hover:bg-accent-deeper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 disabled:cursor-progress disabled:opacity-70"
    >
      {pending ? <Loader2 className="size-4 animate-spin" /> : <LogIn className="size-4" />}
      {pending ? "Memeriksa akun..." : "Masuk"}
    </button>
  );
}

/** Form login: toggle lihat/sembunyikan password. Aksi tetap server action dari halaman. */
export function LoginForm({ aksi }: { aksi: (fd: FormData) => void | Promise<void> }) {
  const [lihat, setLihat] = useState(false);
  return (
    <form action={aksi} className="mt-6 space-y-4">
      <div className="space-y-1.5">
        <label htmlFor="email" className="block text-xs font-medium text-blue-50">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          placeholder="nama@rizkijayaputri.id"
          required
          className="h-10 w-full rounded-lg border border-white/20 bg-surface/10 px-3 text-sm text-white placeholder:text-blue-200/70 focus:border-white/60 focus:outline-none"
        />
      </div>
      <div className="space-y-1.5">
        <label htmlFor="password" className="block text-xs font-medium text-blue-50">
          Password
        </label>
        <div className="relative">
          <input
            id="password"
            name="password"
            type={lihat ? "text" : "password"}
            autoComplete="current-password"
            required
            className="h-10 w-full rounded-lg border border-white/20 bg-surface/10 px-3 pr-10 text-sm text-white focus:border-white/60 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setLihat((v) => !v)}
            aria-label={lihat ? "Sembunyikan password" : "Lihat password"}
            aria-pressed={lihat}
            className="absolute right-1 top-1 inline-flex size-8 items-center justify-center rounded-md text-blue-100 hover:bg-surface/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
          >
            {lihat ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
      </div>
      <TombolMasuk />
    </form>
  );
}

# Toko Syad - Manajemen Toko, Gudang, Kasir (POS), Keuangan

Aplikasi web internal Toko Syad. Next.js (App Router) + TypeScript + Tailwind + shadcn/ui.
Data layer terpisah: mode `local` (JSON lokal, tanpa internet) untuk development, mode `supabase` siap migrasi.

## Jalan lokal

```bash
npm install
cp .env.example .env.local   # DATA_MODE=local
npm run dev                  # http://localhost:3000
```

`.data/db.json` dibuat otomatis dari seed saat pertama kali diakses (gitignored).
Hapus file itu untuk reset data.

## Data layer

Semua akses data lewat `repo()` di `src/lib/data/index.ts`:

- `src/lib/data/local.ts` - baca/tulis `.data/db.json`, seed dari `seed.ts`
- `src/lib/data/supabase.ts` - Supabase client anon key (RLS aktif)
- `src/lib/data/types.ts` - kontrak `Repo`
- `src/lib/types.ts` - tipe tabel (snake_case, sama dengan kolom SQL)
- `src/lib/rbac.ts` - 5 role + matriks menu (dipakai sidebar & guard rute)

Cek cepat: `GET /api/health` -> `{ok, mode, counts}`.

## Login & role (Tahap 2)

- `/login`: form email + password (mode lokal: password seed `demo123`) dan 5 tombol masuk cepat.
- Sesi: cookie httpOnly `ts_uid` (12 jam, atur `LOCAL_SESSION_HOURS`). Cabang aktif: cookie `ts_cabang`.
- `src/proxy.ts`: redirect ke `/login` kalau belum ada sesi (cek optimistis).
- `src/app/(app)/layout.tsx`: shell admin (sidebar lipat + drawer mobile, topbar user/role/cabang).
- Guard role: `requireAccess(href)` di tiap halaman; kalau role tidak berhak -> redirect `/403?dari=<path>` (halaman Akses Ditolak + tombol kembali ke dasbor). Menu dari `menuFor(role)` di `src/lib/rbac.ts`.
- Halaman modul belum dibuat -> `src/app/(app)/[...slug]/page.tsx` (placeholder + guard).
- Auth mode `supabase` sudah ada kodenya (`@supabase/ssr`): login `signInWithPassword`, refresh sesi di `src/proxy.ts`, `getProfile()` baca user + tabel `profiles`. Belum diuji ke project nyata; detail di `HANDOVER.md` bagian 3b.
- Dasbor: kartu Omzet Hari Ini, Omzet Bulan Ini, Total Hutang Supplier, Total Piutang Pelanggan, Stok Menipis, dll + grafik batang omzet 7 hari dari tabel `penjualan`.

UI primitif: shadcn/ui (components.json, style radix-nova, `src/components/ui/`) + Lucide icons.

## Skema & RLS

`supabase/migrations/`:

- `0001_schema.sql` - 25 tabel
- `0002_rls.sql` - helper `app_role()/has_role()` + policy per tabel
- `0003_views_seed.sql` - view kasir tanpa HPP, seed master data

Langkah pindah ke Supabase/Vercel: `HANDOVER.md`.

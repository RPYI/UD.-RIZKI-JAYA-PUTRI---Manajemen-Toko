# UD. RIZKI JAYA PUTRI - Manajemen Toko, Gudang, Kasir (POS), Keuangan

Aplikasi web internal UD. RIZKI JAYA PUTRI. Next.js (App Router) + TypeScript + Tailwind + shadcn/ui.
Data layer terpisah: mode `local` (JSON lokal, tanpa internet) untuk development, mode `supabase` siap migrasi.

## Jalan lokal

```bash
npm install
cp .env.example .env.local   # DATA_MODE=local
npm run dev                  # http://localhost:3000 (atau -p 3001)
```

`.data/db.json` dibuat otomatis dari seed saat pertama kali diakses (gitignored).
Hapus file itu untuk reset data.

## Data layer

Semua akses data lewat `repo()` di `src/lib/data/index.ts`:

- `src/lib/data/contracts.ts` - kontrak `Repo` (`list`, `getById`, `create`, `update`, `remove`, `resetSeed`, operasi atomik)
- `src/lib/data/operasi.ts` - logika operasi atomik (penjualan, pembelian, retur, saldo awal, penyesuaian, hutang/piutang, pembayaran)
- `src/lib/data/local/` - `store.ts` (JSON `.data/db.json` + seed), `repository.ts` (repo), `crudStore.ts` (adapter CRUD)
- `src/lib/data/supabase/` - `client.ts` (klien ber-cookie) + `repository.ts` (repo Supabase, RLS aktif)
- `src/types/erp.ts` - tipe entitas (snake_case, sama dengan kolom SQL); `src/lib/types.ts` shim
- `src/lib/format.ts` - `rupiah`, `tanggal`, `hariIni`, `nomorDokumen`, `buatSku`
- `src/lib/rbac.ts` - 5 role, matriks menu, `canViewCost`, `canAccessRoute`, `defaultRouteForRole`
- `src/lib/permissions.ts` - `canViewCost`, `canManageMaster`, `canManageExpenses`

Cek cepat: `GET /api/health` -> `{ok, mode, counts}`.

## Login & role (Tahap 2)

- `/login`: form email + password (mode lokal: password seed `demo123`) dan 5 tombol masuk cepat.
- Sesi: cookie httpOnly `ts_uid` (12 jam, atur `LOCAL_SESSION_HOURS`). Cabang aktif: cookie `ts_cabang`.
- `src/proxy.ts`: redirect ke `/login` kalau belum ada sesi (cek optimistis).
- `src/app/(app)/layout.tsx`: shell admin (sidebar lipat + drawer mobile, topbar user/role/cabang).
- Guard role: `requireAccess(href)` di tiap halaman; kalau role tidak berhak -> redirect `/403?dari=<path>` (halaman Akses Ditolak + tombol kembali ke dasbor). Menu dari `menuFor(role)` di `src/lib/rbac.ts`.
- Auth mode `supabase` sudah ada kodenya (`@supabase/ssr`): login `signInWithPassword`, refresh sesi di `src/proxy.ts`, `getProfile()` baca user + tabel `profiles`. Belum diuji ke project nyata; detail di `HANDOVER.md` bagian 3b.
- Dasbor: kartu Omzet Hari Ini, Omzet Bulan Ini, Total Hutang Supplier, Total Piutang Pelanggan, Stok Menipis, dll + grafik batang omzet 7 hari dari tabel `penjualan`.

UI primitif: shadcn/ui (components.json, style radix-nova, `src/components/ui/`) + Lucide icons.

## Skema & RLS

`supabase/`:

- `migrations/001_init_rizki_jaya_putri.sql` - satu file: 25 tabel + index + helper `app_role()/has_role()` + RLS 47 policy 5 role + view kasir tanpa HPP + seed master
- `profiles_5_role.sql` - memetakan 5 akun Supabase Auth ke tabel `profiles` (role owner/keuangan/gudang/kasir/supervisor)
- `README.md` - panduan migrasi langkah demi langkah + query verifikasi

Langkah pindah ke Supabase/Vercel: `HANDOVER.md` (repo klien: https://github.com/RPYI/UD.-RIZKI-JAYA-PUTRI---Manajemen-Toko.git).

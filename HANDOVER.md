# HANDOVER - UD. RIZKI JAYA PUTRI

Checklist memindahkan aplikasi dari mode `local` ke akun Supabase + Vercel milik klien.

Repo klien: https://github.com/RPYI/UD.-RIZKI-JAYA-PUTRI---Manajemen-Toko.git (branch `main`).

## 0. Status

- Data layer punya dua mode lewat env `DATA_MODE`: `local` (JSON di `.data/db.json`, seed otomatis) dan `supabase`.
- Skema SQL + RLS siap di `supabase/migrations/`.
- Mode `local` tidak butuh internet maupun akun apa pun.

## 1. Supabase (akun klien)

1. Buat project baru di dashboard Supabase klien. Catat region dan database password.
2. Buka SQL Editor, jalankan satu file: `supabase/migrations/001_init_rizki_jaya_putri.sql`
   (isi: 25 tabel + index + view + RLS 25 tabel / 47 policy untuk 5 role, siap dijalankan sekaligus).
3. Authentication > Sign In / Providers: matikan "Allow new users to sign up" (tanpa public sign-up).
4. Authentication > Users > Add user, buat 5 akun (email + password, centang auto confirm):
   - owner, keuangan, gudang, kasir, supervisor
5. Jalankan `supabase/profiles_5_role.sql` di SQL Editor. Skrip itu memetakan `auth.users` ke
   `profiles` lewat email (id = auth user id, role owner/keuangan/gudang/kasir/supervisor).
   Kalau email klien berbeda, ubah daftar email di blok `values` dulu.
   Tanpa baris `profiles`, akun bisa login tapi semua akses ditolak RLS (by design).
6. Project Settings > API: salin Project URL dan anon (publishable) key. Jangan pakai service_role di aplikasi.

Panduan langkah demi langkah + query verifikasi: `supabase/README.md`.

## 2. Env di Vercel

Isi di Project Settings > Environment Variables (Production + Preview):

```
DATA_MODE=supabase
NEXT_PUBLIC_DATA_MODE=supabase
NEXT_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-key>
```

## 3. Vercel (akun klien)

1. Import repo GitHub klien ke Vercel. Framework terdeteksi Next.js, build `npm run build`.
2. Pasang env di langkah 2, lalu deploy.
3. Cek `https://<domain>/api/health` -> harus `{"ok":true,"mode":"supabase",...}`.

## 3b. Auth di mode supabase (sudah ditulis, belum diuji ke project nyata)

`DATA_MODE=supabase` memakai Supabase Auth email/password (tanpa tombol sign-up publik):

- `src/lib/supabase/server.ts`: klien `@supabase/ssr` per-request yang bawa cookie sesi, jadi query `repo()` jalan sebagai user yang login dan RLS berlaku.
- `src/proxy.ts`: refresh token Supabase + redirect ke `/login` kalau belum ada user.
- `src/lib/auth.ts`: `getProfile()` ambil user dari `supabase.auth.getUser()` lalu baca `profiles` (id = auth user id). Profil nonaktif (`aktif=false`) ditolak.
- `src/lib/actions/auth.ts`: `loginPassword` -> `signInWithPassword`, `logout` -> `signOut`. Tombol 5 akun demo otomatis hilang di mode supabase.
- Manajemen User (`/admin/settings/users`): di mode supabase hanya bisa ubah nama/role/status profil (tanpa tambah/hapus/password) karena akun login dikelola Supabase Auth; halaman menampilkan catatan itu.
- `/api/health` di mode supabase hanya mengembalikan `{ok, mode}` tanpa jumlah baris (endpoint publik).
- Uji yang sudah dilakukan: `/login` mode supabase tampil tanpa panel demo; `/dasbor` tanpa env Supabase memberi error jelas "NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY belum diisi". Alur login nyata belum diuji karena belum ada project Supabase.

Saat migrasi: isi 5 user di Supabase Auth (Dashboard > Authentication > Users), lalu insert baris `profiles` dengan `id` = user id itu dan `role` sesuai.

## 4. Verifikasi RLS setelah live

Login sebagai tiap role lalu cek:
- kasir: ditolak (403) di `/admin/reports/profit-loss`, tidak lihat HPP, tidak bisa tulis `produk`/`pembelian`.
- gudang: bisa CRUD produk/supplier/pembelian, tidak bisa buka biaya operasional.
- keuangan: bisa biaya operasional, hutang, piutang, laporan; tidak bisa ubah produk.
- owner: semua menu.
- anon tanpa login: `select` ke tabel mana pun harus 0 baris.

## 5. Catatan teknis

- Kolom `hpp` di tabel `produk` tidak bisa disembunyikan lewat RLS (RLS per baris, bukan per kolom). Penyembunyian HPP untuk kasir dilakukan di aplikasi + view `v_produk_kasir` (tanpa kolom hpp). Kalau perlu batas di DB juga: `revoke select on produk from authenticated;` lalu `grant select (id,kode,nama,kategori_id,satuan,harga_jual,stok_min,aktif) on produk to authenticated;` — tapi ini juga memotong gudang/owner, jadi lakukan hanya kalau memang mau.
- Mode `supabase` memakai anon key + RLS dengan cookie sesi `@supabase/ssr` (lihat bagian 3b).
- Migrasi bersifat idempoten (`create table if not exists`, `create or replace`), aman dijalankan ulang kecuali policy (`create policy` akan error kalau sudah ada; drop dulu atau pakai project baru).

## 6. Peta modul (mode local, semua sudah berfungsi)

- Dasbor: `/admin` (5 KPI, ring target & margin, stok menipis, jatuh tempo)
- Transaksi: `/admin/transactions/pos`, `/receivables-opening`, `/stock-opening`, `/stock-adjustments`
- Biaya: `/admin/expenses` + `/new` + `/[id]/edit`
- Gudang: `/admin/inventory` (posisi stok, kartu stok, transfer stok antar cabang)
- Pembelian: `/admin/purchases`, `/admin/purchases/returns`, `/admin/payables`, `/admin/payables/opening`
- Laporan: `/admin/reports/{sales,sold-items,stock-history,stock-position,rewards,profit-loss,receivables-aging,payments,payable-payments,daily-closing}`
- Master: `/admin/master/{categories,expense-categories,suppliers,branches,products,customers}`
- Pengaturan: `/admin/settings/{users,app,store}` (store: backup JSON, export CSV per tabel, import, reset seed)
- Backup JSON berisi 24 tabel + key `pengaturan` (`toko`, `app`).
- Data layer: `src/types/erp.ts`, `src/lib/rbac.ts` (+`canViewCost`, `canAccessRoute`, `defaultRouteForRole`), `src/lib/format.ts`, `src/lib/data/{contracts,operasi,seed}.ts`, `src/lib/data/local/{store,repository}.ts`, `src/lib/data/supabase/{client,repository}.ts`. Catatan: mode local menyimpan JSON di server (`.data/db.json`), bukan localStorage browser, karena halaman dirender di server; kontrak repo sama sehingga mode supabase tinggal ganti env.


## Catatan performa (local-first)

- `next.config.ts`: `experimental.optimizePackageImports: ["lucide-react"]`, `poweredByHeader: false`. Cache-Control untuk `_next/static` sengaja TIDAK di-override karena Next sudah set `immutable` sendiri (custom header memicu peringatan build).
- `src/lib/data/local/store.ts`: cache in-memory level modul + counter `versiCache()` dan `invalidate()`; mutasi lewat repo tidak perlu baca ulang file.
- `src/components/jam-topbar.tsx`: jam dipisah supaya tick 1 detik tidak me-render ulang AppShell.
- `menuFor(role)` di `src/lib/rbac.ts` di-memoize per role.
- `xlsx` di-import dinamis di dalam handler Export (CrudManager, LaporanTabel, CekHarga).
- Pencarian pakai `useDeferredValue` (CrudManager, Cek Harga & Stok; Cek Harga juga cocokkan harga jual).
- Uji cepat: `npm run build && npx next start -p 3100`, lalu `curl -b "ts_uid=u-owner" -w "%{time_total}" http://localhost:3100/admin` -> sekitar 25-35 ms warm di mesin dev ini (dev mode 130-400 ms setelah compile karena HMR).

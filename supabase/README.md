# Panduan migrasi Supabase - UD. RIZKI JAYA PUTRI

Urutan menjalankan di project Supabase milik klien (sekali saja, sekitar 5 menit).

## 1. Buat project

Dashboard Supabase > New project. Catat region + database password (password ini tidak dipakai aplikasi).
Buka Project Settings > API, catat:

- Project URL (https://<ref>.supabase.co)
- anon / publishable key

Service_role key TIDAK dipakai di aplikasi ini.

## 2. Jalankan skema + RLS

SQL Editor > New query > tempel isi `migrations/001_init_rizki_jaya_putri.sql` > Run.
Satu file itu berisi 25 tabel, index, helper `app_role()/has_role()`, RLS + policy untuk 5 role, view tanpa HPP, seed master (cabang, kategori, pengaturan), dan GRANT untuk role `authenticated`.

Kalau database sudah terlanjur dibuat dari versi lama file ini (tanpa GRANT tabel), jalankan juga `migrations/002_grant_authenticated.sql`. Tanpa GRANT itu, user yang sudah login tetap ditolak `permission denied for table ...` walau policy RLS benar (gejalanya halaman 500 di Vercel). Role `anon` sengaja tidak diberi akses tabel apa pun.

Cek cepat sesudah jalan:

```sql
select count(*) as jumlah_tabel from information_schema.tables
where table_schema = 'public' and table_type = 'BASE TABLE';            -- harus 25

select count(*) as tabel_tanpa_rls from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity; -- harus 0

select count(*) as jumlah_policy from pg_policies where schemaname = 'public'; -- harus 47

select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r'
  and not has_table_privilege('authenticated', c.oid, 'SELECT'); -- harus 0 baris
```

## 3. Matikan public sign-up

Authentication > Sign In / Providers (Project Configuration): matikan **Allow new users to sign up**.
Aplikasi ini tidak punya halaman daftar; akun hanya dibuat Owner dari dashboard.

Sekalian di Authentication > URL Configuration: isi Site URL dengan domain Vercel klien.

## 4. Buat 5 akun login

Authentication > Users > Add user > Create new user, untuk tiap email di bawah (password pilih sendiri, centang Auto Confirm User):

- owner@rizkijayaputri.id
- keuangan@rizkijayaputri.id
- gudang@rizkijayaputri.id
- kasir@rizkijayaputri.id
- supervisor@rizkijayaputri.id

Lalu SQL Editor > tempel isi `profiles_5_role.sql` > Run.
Skrip itu memetakan `auth.users.id` ke tabel `profiles` lewat email (role: owner, keuangan, gudang, kasir, supervisor).
Kalau email klien berbeda, ubah daftar email di blok `values` sebelum menjalankan.

Verifikasi:

```sql
select email, role, aktif from profiles order by role;  -- harus 5 baris
```

Tanpa baris `profiles`, akun bisa login tapi semua permintaan ditolak RLS (memang disengaja).

## 5a. Pakai tombol Add di kartu Supabase (Vercel > Storage/Integrations)

Kalau muncul kartu "Supabase - Postgres backend" dengan tombol Add di dashboard Vercel:

1. Klik Add, pilih akun/organisasi Supabase milik klien (bukan akun pribadi developer).
2. Pilih Create new project. Nama `ud-rizki-jaya-putri`, region Singapore (terdekat), isi database password, klik Create.
3. Pada langkah Connect, pilih project tadi lalu klik Connect/Install. Integrasi otomatis menulis env ke project Vercel:
   `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, kredensial Postgres.
   Aplikasi menerima dua nama key: anon key lama (`NEXT_PUBLIC_SUPABASE_ANON_KEY`) atau publishable key baru. Service role tidak dipakai.
4. Tambahkan sendiri dua env ini (Settings > Environment Variables, centang Production + Preview + Development):
   `DATA_MODE=supabase` dan `NEXT_PUBLIC_DATA_MODE=supabase`.
5. Redeploy (Deployments > titik tiga > Redeploy) supaya env baru terbaca.
6. Buka project Supabase tadi, lanjut ke langkah 2 di panduan ini (jalankan SQL, matikan sign-up, buat 5 akun, jalankan `profiles_5_role.sql`).
7. Cek `https://<domain>/api/health` -> `{"ok":true,"mode":"supabase"}`. Kalau masih 500 dan pesan "belum diisi", env belum terbaca: redeploy ulang.

Catatan: integrasi Vercel tidak menjalankan SQL. Skema dan RLS tetap dijalankan manual di SQL Editor (langkah 2).

## 5. Isi env di Vercel (manual, kalau tidak pakai integrasi)

Project Settings > Environment Variables (Production + Preview):

```
DATA_MODE=supabase
NEXT_PUBLIC_DATA_MODE=supabase
NEXT_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-key>
```

Deploy ulang. Cek `https://<domain>/api/health` -> `{"ok":true,"mode":"supabase"}`.
Login sebagai owner -> dasbor terisi; login kasir -> menu terbatas, tanpa HPP.

## 6. Uji RLS setelah live

- Tanpa login: `select * from produk` lewat REST anon -> 0 baris.
- kasir: bisa buka POS, buka `/admin/reports/profit-loss` -> halaman 403, tidak lihat HPP.
- gudang: bisa produk/supplier/pembelian, tidak bisa biaya operasional.
- keuangan: bisa biaya, hutang, piutang, laporan; tidak bisa ubah produk.
- owner: semua menu.
- Manajemen User di mode supabase hanya mengubah nama/role/status profil; tambah/hapus akun lewat Authentication > Users.

## Catatan

- Migrasi idempoten untuk `create table if not exists` / `create or replace`, tapi `create policy` akan error kalau dijalankan dua kali. Untuk project baru aman; kalau perlu ulang: `drop policy <nama> on <tabel>;` dulu.
- Kolom `hpp` di `produk` tidak bisa disembunyikan per kolom lewat RLS. Penyembunyian HPP untuk kasir dilakukan di aplikasi + view `v_produk_kasir`. Detail di `../HANDOVER.md` bagian 5.

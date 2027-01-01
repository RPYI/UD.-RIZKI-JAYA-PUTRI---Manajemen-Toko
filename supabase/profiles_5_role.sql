-- profiles_5_role.sql
-- Jalankan SETELAH 5 user dibuat di Supabase Auth (Authentication > Users > Add user).
-- Skrip ini memetakan auth.users -> tabel profiles berdasarkan email, tanpa perlu salin UUID manual.
-- Aman dijalankan ulang (on conflict update). Ubah email di blok values kalau email klien beda.

insert into profiles (id, nama, email, role, aktif)
select u.id, v.nama, u.email, v.role, true
from auth.users u
join (
  values
    ('owner@rizkijayaputri.id',      'Owner UD. RIZKI JAYA PUTRI', 'owner'),
    ('keuangan@rizkijayaputri.id',   'Admin Keuangan',             'keuangan'),
    ('gudang@rizkijayaputri.id',     'Admin Gudang',               'gudang'),
    ('kasir@rizkijayaputri.id',      'Kasir 1',                    'kasir'),
    ('supervisor@rizkijayaputri.id', 'Supervisor',                 'supervisor')
) as v(email, nama, role) on lower(u.email) = lower(v.email)
on conflict (id) do update
  set nama = excluded.nama,
      email = excluded.email,
      role = excluded.role,
      aktif = true;

-- Cek hasil: harus 5 baris, role lengkap.
--   select email, role, aktif from profiles order by role;

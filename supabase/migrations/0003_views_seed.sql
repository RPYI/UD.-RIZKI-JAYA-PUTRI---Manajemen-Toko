-- 0003_views_seed.sql
-- View aman untuk kasir (tanpa HPP) + seed master data awal.

-- View tanpa kolom modal; security_invoker supaya RLS tabel dasar tetap berlaku.
create or replace view v_produk_kasir
with (security_invoker = true) as
select id, kode, nama, kategori_id, satuan, harga_jual, stok_min, aktif, created_at
from produk;

create or replace view v_stok_produk
with (security_invoker = true) as
select s.produk_id, p.kode, p.nama, p.satuan, p.stok_min, s.cabang_id, c.nama as cabang_nama, s.qty
from stok s
join produk p on p.id = s.produk_id
join cabang c on c.id = s.cabang_id;

-- ---------- seed ----------
insert into cabang (kode, nama, alamat) values ('PST', 'Toko Pusat', 'Toko Syad Pusat')
on conflict (kode) do nothing;

insert into kategori_produk (nama) values ('Sembako'), ('Minuman'), ('Makanan Ringan'), ('Alat Tulis')
on conflict (nama) do nothing;

insert into kategori_biaya (nama) values ('Listrik & Air'), ('Gaji'), ('Sewa'), ('Transport'), ('Lain-lain')
on conflict (nama) do nothing;

insert into pengaturan (key, value) values
  ('toko', '{"nama":"Toko Syad","alamat":"","telepon":"","mata_uang":"IDR"}'::jsonb),
  ('poin_reward', '{"aktif":true,"rupiah_per_poin":10000,"poin_per_transaksi":1}'::jsonb)
on conflict (key) do nothing;

-- Akun login TIDAK di-seed di SQL karena harus lewat Supabase Auth.
-- Langkah: Authentication > Users > Add user (email + password, centang auto confirm),
-- lalu insert baris profiles dengan id = user id tersebut. Contoh:
--   insert into profiles (id, nama, email, role) values ('<auth-user-uuid>', 'Owner Toko Syad', 'owner@tokosyad.id', 'owner');

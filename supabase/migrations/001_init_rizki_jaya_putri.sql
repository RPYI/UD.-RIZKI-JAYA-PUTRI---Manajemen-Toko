-- 001_init_rizki_jaya_putri.sql
-- Skema + RLS + view untuk UD. RIZKI JAYA PUTRI. Jalankan sekali di SQL Editor Supabase klien.
-- Isi: (1) tabel & index, (2) RLS 5 role, (3) view kasir + seed awal.

-- 0001_schema.sql
-- Skema inti UD. RIZKI JAYA PUTRI: master data, stok, pembelian, penjualan (POS), keuangan.
-- Semua uang numeric(14,2), semua qty numeric(14,2) supaya satuan kg/liter aman.

create extension if not exists pgcrypto;

-- ---------- master ----------
create table if not exists cabang (
  id uuid primary key default gen_random_uuid(),
  kode text not null unique,
  nama text not null,
  alamat text,
  telepon text,
  aktif boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nama text not null,
  email text,
  role text not null check (role in ('owner','keuangan','gudang','kasir','supervisor')),
  aktif boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists kategori_produk (
  id uuid primary key default gen_random_uuid(),
  nama text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists kategori_biaya (
  id uuid primary key default gen_random_uuid(),
  nama text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists supplier (
  id uuid primary key default gen_random_uuid(),
  nama text not null,
  kontak text,
  telepon text,
  alamat text,
  catatan text,
  created_at timestamptz not null default now()
);

create table if not exists pelanggan (
  id uuid primary key default gen_random_uuid(),
  nama text not null,
  telepon text,
  alamat text,
  catatan text,
  created_at timestamptz not null default now()
);

create table if not exists produk (
  id uuid primary key default gen_random_uuid(),
  kode text not null unique,
  nama text not null,
  kategori_id uuid references kategori_produk(id) on delete set null,
  satuan text not null default 'pcs',
  hpp numeric(14,2) not null default 0,
  harga_jual numeric(14,2) not null default 0,
  stok_min numeric(14,2) not null default 0,
  aktif boolean not null default true,
  created_at timestamptz not null default now()
);

-- ---------- stok ----------
create table if not exists stok (
  produk_id uuid not null references produk(id) on delete cascade,
  cabang_id uuid not null references cabang(id) on delete cascade,
  qty numeric(14,2) not null default 0,
  primary key (produk_id, cabang_id)
);

create table if not exists kartu_stok (
  id uuid primary key default gen_random_uuid(),
  produk_id uuid not null references produk(id) on delete cascade,
  cabang_id uuid not null references cabang(id) on delete cascade,
  tanggal timestamptz not null default now(),
  tipe text not null check (tipe in ('saldo_awal','pembelian','penjualan','retur_pembelian','penyesuaian','transfer_keluar','transfer_masuk')),
  qty numeric(14,2) not null, -- positif = masuk, negatif = keluar
  hpp numeric(14,2),
  keterangan text,
  ref_id uuid,
  created_by uuid references profiles(id) on delete set null
);
create index if not exists idx_kartu_stok_produk on kartu_stok(produk_id, tanggal desc);
create index if not exists idx_kartu_stok_cabang on kartu_stok(cabang_id, tanggal desc);

create table if not exists saldo_awal_stok (
  id uuid primary key default gen_random_uuid(),
  tanggal date not null default current_date,
  produk_id uuid not null references produk(id) on delete cascade,
  cabang_id uuid not null references cabang(id) on delete cascade,
  qty numeric(14,2) not null default 0,
  hpp numeric(14,2) not null default 0,
  keterangan text,
  created_at timestamptz not null default now()
);

create table if not exists penyesuaian_stok (
  id uuid primary key default gen_random_uuid(),
  tanggal date not null default current_date,
  cabang_id uuid not null references cabang(id) on delete cascade,
  keterangan text,
  created_at timestamptz not null default now()
);

create table if not exists penyesuaian_stok_item (
  id uuid primary key default gen_random_uuid(),
  penyesuaian_id uuid not null references penyesuaian_stok(id) on delete cascade,
  produk_id uuid not null references produk(id) on delete cascade,
  qty_sistem numeric(14,2) not null default 0,
  qty_fisik numeric(14,2) not null default 0,
  selisih numeric(14,2) generated always as (qty_fisik - qty_sistem) stored
);

-- ---------- pembelian & hutang ----------
create table if not exists pembelian (
  id uuid primary key default gen_random_uuid(),
  nomor text not null unique,
  tanggal date not null default current_date,
  supplier_id uuid references supplier(id) on delete set null,
  cabang_id uuid not null references cabang(id) on delete cascade,
  total numeric(14,2) not null default 0,
  status_bayar text not null default 'lunas' check (status_bayar in ('lunas','hutang')),
  jatuh_tempo date,
  catatan text,
  created_by uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists idx_pembelian_tanggal on pembelian(tanggal desc);

create table if not exists pembelian_item (
  id uuid primary key default gen_random_uuid(),
  pembelian_id uuid not null references pembelian(id) on delete cascade,
  produk_id uuid not null references produk(id) on delete restrict,
  qty numeric(14,2) not null default 0,
  harga_satuan numeric(14,2) not null default 0,
  subtotal numeric(14,2) not null default 0
);

create table if not exists retur_pembelian (
  id uuid primary key default gen_random_uuid(),
  nomor text not null unique,
  tanggal date not null default current_date,
  pembelian_id uuid references pembelian(id) on delete set null,
  supplier_id uuid references supplier(id) on delete set null,
  cabang_id uuid not null references cabang(id) on delete cascade,
  total numeric(14,2) not null default 0,
  keterangan text,
  created_at timestamptz not null default now()
);

create table if not exists retur_pembelian_item (
  id uuid primary key default gen_random_uuid(),
  retur_id uuid not null references retur_pembelian(id) on delete cascade,
  produk_id uuid not null references produk(id) on delete restrict,
  qty numeric(14,2) not null default 0,
  harga_satuan numeric(14,2) not null default 0,
  subtotal numeric(14,2) not null default 0
);

create table if not exists hutang (
  id uuid primary key default gen_random_uuid(),
  supplier_id uuid not null references supplier(id) on delete cascade,
  sumber text not null default 'pembelian' check (sumber in ('saldo_awal','pembelian')),
  ref_id uuid,
  tanggal date not null default current_date,
  jumlah numeric(14,2) not null default 0,
  jatuh_tempo date,
  catatan text,
  created_at timestamptz not null default now()
);
create index if not exists idx_hutang_supplier on hutang(supplier_id);

create table if not exists pembayaran_hutang (
  id uuid primary key default gen_random_uuid(),
  hutang_id uuid not null references hutang(id) on delete cascade,
  tanggal date not null default current_date,
  jumlah numeric(14,2) not null default 0,
  metode text,
  catatan text,
  created_by uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ---------- penjualan & piutang ----------
create table if not exists penjualan (
  id uuid primary key default gen_random_uuid(),
  nomor text not null unique,
  tanggal timestamptz not null default now(),
  cabang_id uuid not null references cabang(id) on delete cascade,
  kasir_id uuid references profiles(id) on delete set null,
  pelanggan_id uuid references pelanggan(id) on delete set null,
  subtotal numeric(14,2) not null default 0,
  diskon numeric(14,2) not null default 0,
  total numeric(14,2) not null default 0,
  metode_bayar text not null default 'tunai' check (metode_bayar in ('tunai','qris','transfer','kredit')),
  bayar numeric(14,2) not null default 0,
  kembali numeric(14,2) not null default 0,
  status text not null default 'lunas' check (status in ('lunas','piutang')),
  catatan text,
  created_at timestamptz not null default now()
);
create index if not exists idx_penjualan_tanggal on penjualan(tanggal desc);
create index if not exists idx_penjualan_cabang on penjualan(cabang_id, tanggal desc);

create table if not exists penjualan_item (
  id uuid primary key default gen_random_uuid(),
  penjualan_id uuid not null references penjualan(id) on delete cascade,
  produk_id uuid not null references produk(id) on delete restrict,
  qty numeric(14,2) not null default 0,
  harga_jual numeric(14,2) not null default 0,
  hpp numeric(14,2) not null default 0, -- snapshot modal saat transaksi
  subtotal numeric(14,2) not null default 0
);

create table if not exists poin_reward (
  id uuid primary key default gen_random_uuid(),
  pelanggan_id uuid not null references pelanggan(id) on delete cascade,
  penjualan_id uuid references penjualan(id) on delete set null,
  tanggal timestamptz not null default now(),
  tipe text not null default 'dapat' check (tipe in ('dapat','pakai')),
  poin integer not null default 0,
  keterangan text
);
create index if not exists idx_poin_pelanggan on poin_reward(pelanggan_id);

create table if not exists piutang (
  id uuid primary key default gen_random_uuid(),
  pelanggan_id uuid not null references pelanggan(id) on delete cascade,
  sumber text not null default 'penjualan' check (sumber in ('saldo_awal','penjualan')),
  ref_id uuid,
  tanggal date not null default current_date,
  jumlah numeric(14,2) not null default 0,
  jatuh_tempo date,
  catatan text,
  created_at timestamptz not null default now()
);
create index if not exists idx_piutang_pelanggan on piutang(pelanggan_id);

create table if not exists pembayaran_piutang (
  id uuid primary key default gen_random_uuid(),
  piutang_id uuid not null references piutang(id) on delete cascade,
  tanggal date not null default current_date,
  jumlah numeric(14,2) not null default 0,
  metode text,
  catatan text,
  created_by uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ---------- biaya & pengaturan ----------
create table if not exists biaya_operasional (
  id uuid primary key default gen_random_uuid(),
  tanggal date not null default current_date,
  kategori_biaya_id uuid references kategori_biaya(id) on delete set null,
  cabang_id uuid not null references cabang(id) on delete cascade,
  jumlah numeric(14,2) not null default 0,
  keterangan text,
  created_by uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists idx_biaya_tanggal on biaya_operasional(tanggal desc);

create table if not exists pengaturan (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);


-- ===== (2) RLS 5 role =====
-- RLS + helper role. Jalankan setelah 0001_schema.sql.
-- Prinsip: default DENY, tiap tabel dapat satu policy per peran yang diizinkan.

-- ---------- helper ----------
-- security definer supaya tidak kena RLS profiles (hindari rekursi).
create or replace function public.app_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid() and aktif = true;
$$;

create or replace function public.has_role(variadic roles text[])
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.app_role() = any(roles), false);
$$;

revoke all on function public.app_role() from public;
revoke all on function public.has_role(text[]) from public;
grant execute on function public.app_role() to authenticated;
grant execute on function public.has_role(text[]) to authenticated;

-- ---------- profiles ----------
alter table profiles enable row level security;
create policy profiles_read on profiles for select to authenticated
  using (id = auth.uid() or has_role('owner'));
create policy profiles_write on profiles for all to authenticated
  using (has_role('owner')) with check (has_role('owner'));

-- ---------- master data ----------
alter table cabang enable row level security;
create policy cabang_read on cabang for select to authenticated using (true);
create policy cabang_write on cabang for all to authenticated
  using (has_role('owner')) with check (has_role('owner'));

alter table kategori_produk enable row level security;
create policy kategori_produk_read on kategori_produk for select to authenticated using (true);
create policy kategori_produk_write on kategori_produk for all to authenticated
  using (has_role('owner','gudang')) with check (has_role('owner','gudang'));

alter table kategori_biaya enable row level security;
create policy kategori_biaya_read on kategori_biaya for select to authenticated using (true);
create policy kategori_biaya_write on kategori_biaya for all to authenticated
  using (has_role('owner','keuangan')) with check (has_role('owner','keuangan'));

alter table supplier enable row level security;
create policy supplier_read on supplier for select to authenticated using (true);
create policy supplier_write on supplier for all to authenticated
  using (has_role('owner','gudang')) with check (has_role('owner','gudang'));

alter table pelanggan enable row level security;
create policy pelanggan_read on pelanggan for select to authenticated using (true);
create policy pelanggan_write on pelanggan for all to authenticated
  using (has_role('owner','gudang','kasir','supervisor')) with check (has_role('owner','gudang','kasir','supervisor'));

-- produk: kasir boleh baca (lewat view v_produk_kasir tanpa hpp), tulis owner/gudang
alter table produk enable row level security;
create policy produk_read on produk for select to authenticated
  using (has_role('owner','gudang','keuangan','supervisor','kasir'));
create policy produk_write on produk for all to authenticated
  using (has_role('owner','gudang')) with check (has_role('owner','gudang'));

-- ---------- stok ----------
alter table stok enable row level security;
create policy stok_read on stok for select to authenticated using (true);
create policy stok_write on stok for all to authenticated
  using (has_role('owner','gudang','kasir','supervisor'))
  with check (has_role('owner','gudang','kasir','supervisor'));

alter table kartu_stok enable row level security;
create policy kartu_stok_read on kartu_stok for select to authenticated using (true);
create policy kartu_stok_write on kartu_stok for all to authenticated
  using (has_role('owner','gudang','kasir','supervisor'))
  with check (has_role('owner','gudang','kasir','supervisor'));

alter table saldo_awal_stok enable row level security;
create policy saldo_awal_stok_all on saldo_awal_stok for all to authenticated
  using (has_role('owner','gudang','keuangan')) with check (has_role('owner','gudang'));

alter table penyesuaian_stok enable row level security;
create policy penyesuaian_stok_all on penyesuaian_stok for all to authenticated
  using (has_role('owner','gudang')) with check (has_role('owner','gudang'));

alter table penyesuaian_stok_item enable row level security;
create policy penyesuaian_stok_item_all on penyesuaian_stok_item for all to authenticated
  using (has_role('owner','gudang')) with check (has_role('owner','gudang'));

-- ---------- pembelian & hutang ----------
alter table pembelian enable row level security;
create policy pembelian_read on pembelian for select to authenticated
  using (has_role('owner','gudang','keuangan'));
create policy pembelian_write on pembelian for all to authenticated
  using (has_role('owner','gudang')) with check (has_role('owner','gudang'));

alter table pembelian_item enable row level security;
create policy pembelian_item_read on pembelian_item for select to authenticated
  using (has_role('owner','gudang','keuangan'));
create policy pembelian_item_write on pembelian_item for all to authenticated
  using (has_role('owner','gudang')) with check (has_role('owner','gudang'));

alter table retur_pembelian enable row level security;
create policy retur_pembelian_all on retur_pembelian for all to authenticated
  using (has_role('owner','gudang','keuangan')) with check (has_role('owner','gudang'));

alter table retur_pembelian_item enable row level security;
create policy retur_pembelian_item_all on retur_pembelian_item for all to authenticated
  using (has_role('owner','gudang','keuangan')) with check (has_role('owner','gudang'));

alter table hutang enable row level security;
create policy hutang_read on hutang for select to authenticated
  using (has_role('owner','keuangan','gudang'));
create policy hutang_write on hutang for all to authenticated
  using (has_role('owner','keuangan','gudang')) with check (has_role('owner','keuangan','gudang'));

alter table pembayaran_hutang enable row level security;
create policy pembayaran_hutang_all on pembayaran_hutang for all to authenticated
  using (has_role('owner','keuangan')) with check (has_role('owner','keuangan'));

-- ---------- penjualan & piutang ----------
alter table penjualan enable row level security;
create policy penjualan_read on penjualan for select to authenticated
  using (has_role('owner','keuangan','kasir','supervisor'));
create policy penjualan_insert on penjualan for insert to authenticated
  with check (has_role('owner','kasir','supervisor'));
create policy penjualan_update on penjualan for update to authenticated
  using (has_role('owner')) with check (has_role('owner'));
create policy penjualan_delete on penjualan for delete to authenticated
  using (has_role('owner'));

alter table penjualan_item enable row level security;
create policy penjualan_item_read on penjualan_item for select to authenticated
  using (has_role('owner','keuangan','kasir','supervisor'));
create policy penjualan_item_insert on penjualan_item for insert to authenticated
  with check (has_role('owner','kasir','supervisor'));
create policy penjualan_item_update on penjualan_item for update to authenticated
  using (has_role('owner')) with check (has_role('owner'));
create policy penjualan_item_delete on penjualan_item for delete to authenticated
  using (has_role('owner'));

alter table poin_reward enable row level security;
create policy poin_reward_read on poin_reward for select to authenticated
  using (has_role('owner','keuangan','kasir','supervisor'));
create policy poin_reward_write on poin_reward for all to authenticated
  using (has_role('owner','kasir','supervisor')) with check (has_role('owner','kasir','supervisor'));

alter table piutang enable row level security;
create policy piutang_read on piutang for select to authenticated
  using (has_role('owner','keuangan','kasir','supervisor'));
create policy piutang_write on piutang for all to authenticated
  using (has_role('owner','keuangan','kasir','supervisor'))
  with check (has_role('owner','keuangan','kasir','supervisor'));

alter table pembayaran_piutang enable row level security;
create policy pembayaran_piutang_read on pembayaran_piutang for select to authenticated
  using (has_role('owner','keuangan','kasir','supervisor'));
create policy pembayaran_piutang_write on pembayaran_piutang for all to authenticated
  using (has_role('owner','keuangan','kasir','supervisor'))
  with check (has_role('owner','keuangan','kasir','supervisor'));

-- ---------- biaya & pengaturan ----------
alter table biaya_operasional enable row level security;
create policy biaya_operasional_all on biaya_operasional for all to authenticated
  using (has_role('owner','keuangan')) with check (has_role('owner','keuangan'));

alter table pengaturan enable row level security;
create policy pengaturan_read on pengaturan for select to authenticated using (true);
create policy pengaturan_write on pengaturan for all to authenticated
  using (has_role('owner')) with check (has_role('owner'));

-- ---------- sengaja tanpa policy (service_role only) ----------
-- Tidak ada tabel khusus service_role di skema ini.


-- ===== (3) View kasir + seed awal =====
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
insert into cabang (kode, nama, alamat) values ('PST', 'UD. RIZKI JAYA PUTRI Pusat', 'Jl. Raya Pusat No. 1')
on conflict (kode) do nothing;

insert into kategori_produk (nama) values ('Sembako'), ('Minuman'), ('Makanan Ringan'), ('Alat Tulis')
on conflict (nama) do nothing;

insert into kategori_biaya (nama) values ('Listrik & Air'), ('Gaji'), ('Sewa'), ('Transport'), ('Lain-lain')
on conflict (nama) do nothing;

insert into pengaturan (key, value) values
  ('toko', '{"nama":"UD. RIZKI JAYA PUTRI","alamat":"","telepon":"","footer_struk":"Terima kasih sudah berbelanja","mata_uang":"IDR"}'::jsonb),
  ('poin_reward', '{"aktif":true,"rupiah_per_poin":10000,"poin_per_transaksi":1}'::jsonb)
on conflict (key) do nothing;

-- Akun login TIDAK di-seed di SQL karena harus lewat Supabase Auth.
-- Langkah: Authentication > Users > Add user (email + password, centang auto confirm),
-- lalu insert baris profiles dengan id = user id tersebut. Contoh:
--   insert into profiles (id, nama, email, role) values ('<auth-user-uuid>', 'Owner UD. RIZKI JAYA PUTRI', 'owner@rizkijayaputri.id', 'owner');

-- ---------- hak akses tabel untuk user yang login ----------
-- RLS hanya membatasi BARIS. Tanpa GRANT ini semua query dari user login
-- gagal "permission denied for table ..." (halaman 500 di Vercel).
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public
  grant usage, select on sequences to authenticated;
-- anon sengaja tidak diberi akses tabel apa pun: aplikasi wajib login.

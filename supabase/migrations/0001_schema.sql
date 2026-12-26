-- 0001_schema.sql
-- Skema inti Toko Syad: master data, stok, pembelian, penjualan (POS), keuangan.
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
  tipe text not null check (tipe in ('saldo_awal','pembelian','penjualan','retur_pembelian','penyesuaian')),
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

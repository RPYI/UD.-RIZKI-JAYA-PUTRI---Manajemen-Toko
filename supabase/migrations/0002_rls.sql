-- 0002_rls.sql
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

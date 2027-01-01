-- Jalankan HANYA kalau database sudah dibuat dari 001 sebelum tambahan grant ini.
-- Project baru: cukup 001 (grant sudah ikut di dalamnya).
-- Aman dijalankan berulang.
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

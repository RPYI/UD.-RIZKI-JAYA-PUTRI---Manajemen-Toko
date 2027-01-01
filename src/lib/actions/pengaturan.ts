"use server";

import { revalidatePath } from "next/cache";
import { requireAccess } from "@/lib/auth";
import { dataMode, repo } from "@/lib/data";
import { TABLES, type Profile, type Role, type TableName } from "@/lib/types";

export interface DataUser {
  id?: string;
  nama: string;
  email: string;
  role: Role;
  aktif: boolean;
  password?: string;
}

const HREF_USER = "/admin/settings/users";
const HREF_APP = "/admin/settings/app";
const HREF_TOKO = "/admin/settings/store";

export async function simpanUser(d: DataUser) {
  const p = await requireAccess(HREF_USER);
  const r = repo();
  if (!d.nama.trim() || !d.email.trim()) throw new Error("Nama dan email wajib diisi");

  // Mode supabase: akun login dibuat di Supabase Auth (tanpa public sign-up).
  // Di sini hanya boleh ubah nama/role/status profil yang sudah punya auth user.
  if (dataMode() === "supabase") {
    if (!d.id) throw new Error("Akun login dibuat di Supabase Auth, bukan di sini");
    if (d.id === p.id && !d.aktif) throw new Error("Tidak bisa menonaktifkan akun sendiri");
    await r.update("profiles", d.id, {
      nama: d.nama.trim(),
      email: d.email.trim(),
      role: d.role,
      aktif: d.aktif,
    });
    revalidatePath(HREF_USER);
    return { ok: true as const };
  }

  if (d.id) {
    const patch: Partial<Profile> = {
      nama: d.nama.trim(),
      email: d.email.trim(),
      role: d.role,
      aktif: d.aktif,
    };
    if (d.password) patch.password = d.password;
    if (d.id === p.id && !d.aktif) throw new Error("Tidak bisa menonaktifkan akun sendiri");
    await r.update("profiles", d.id, patch);
  } else {
    if (!d.password) throw new Error("Password wajib untuk user baru");
    await r.create("profiles", {
      nama: d.nama.trim(),
      email: d.email.trim(),
      role: d.role,
      aktif: d.aktif,
      password: d.password,
      created_at: new Date().toISOString(),
    });
  }
  revalidatePath(HREF_USER);
  return { ok: true as const };
}

export async function hapusUser(id: string) {
  const p = await requireAccess(HREF_USER);
  if (dataMode() === "supabase") throw new Error("Hapus akun lewat Supabase Auth");
  if (id === p.id) throw new Error("Tidak bisa menghapus akun sendiri");
  const r = repo();
  const semua = await r.list<Profile>("profiles");
  const target = semua.find((u) => u.id === id);
  if (target?.role === "owner" && semua.filter((u) => u.role === "owner" && u.aktif).length <= 1) {
    throw new Error("Minimal harus ada satu owner aktif");
  }
  await r.remove("profiles", id);
  revalidatePath(HREF_USER);
  return { ok: true as const };
}

export async function simpanPengaturanApp(d: Record<string, unknown>) {
  await requireAccess(HREF_APP);
  await repo().setSetting("app", d);
  revalidatePath(HREF_APP);
  return { ok: true as const };
}

export async function simpanPengaturanToko(d: Record<string, unknown>) {
  await requireAccess(HREF_TOKO);
  await repo().setSetting("toko", d);
  revalidatePath(HREF_TOKO);
  return { ok: true as const };
}

/** Backup seluruh tabel + pengaturan dalam satu file JSON. */
export async function eksporSemua() {
  await requireAccess(HREF_TOKO);
  const r = repo();
  const tabel: Record<string, unknown[]> = {};
  for (const t of TABLES) tabel[t] = await r.list(t);
  const pengaturan = { toko: await r.getSetting("toko"), app: await r.getSetting("app") };
  return JSON.stringify({ versi: 1, waktu: new Date().toISOString(), tabel, pengaturan }, null, 2);
}

/** Timpa seluruh data dari file backup JSON hasil eksporSemua(). */
export async function imporBackup(teks: string) {
  await requireAccess(HREF_TOKO);
  let data: { tabel?: Record<string, unknown[]>; pengaturan?: Record<string, unknown> };
  try {
    data = JSON.parse(teks);
  } catch {
    throw new Error("File backup bukan JSON yang valid");
  }
  if (!data || typeof data !== "object" || !data.tabel) throw new Error("Struktur backup tidak dikenali");
  const r = repo();
  await r.resetSeed();
  for (const t of TABLES) {
    const rows = data.tabel[t];
    if (!Array.isArray(rows)) continue;
    for (const row of rows) {
      if (row && typeof row === "object") await r.create(t, row as Record<string, unknown>);
    }
  }
  for (const key of ["toko", "app"] as const) {
    const v = data.pengaturan?.[key];
    if (v) await r.setSetting(key, v);
  }
  revalidatePath("/admin", "layout");
  return { ok: true as const };
}

export async function resetSeed() {
  await requireAccess(HREF_TOKO);
  await repo().resetSeed();
  revalidatePath("/admin", "layout");
  return { ok: true as const };
}

/** CSV satu tabel (pemisah ; supaya rapi dibuka Excel Indonesia). */
export async function eksporCsv(tabel: TableName) {
  await requireAccess(HREF_TOKO);
  const rows = await repo().list<Record<string, unknown>>(tabel);
  const kolom = [...new Set(rows.flatMap((x) => Object.keys(x)))];
  const sel = (v: unknown) => {
    const s = v === null || v === undefined ? "" : typeof v === "object" ? JSON.stringify(v) : String(v);
    return /[";\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  return [kolom.join(";"), ...rows.map((x) => kolom.map((k) => sel(x[k])).join(";"))].join("\n");
}

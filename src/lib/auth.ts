import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { dataMode, repo } from "@/lib/data";
import { canAccess } from "@/lib/rbac";
import type { Cabang, Profile } from "@/lib/types";

export const COOKIE_SESI = "ts_uid";
export const COOKIE_CABANG = "ts_cabang";

function maxAge() {
  const jam = Number(process.env.LOCAL_SESSION_HOURS ?? 12);
  return (Number.isFinite(jam) ? jam : 12) * 3600;
}

/**
 * Profil yang sedang login.
 * Mode local: cookie ts_uid berisi id profile (tanpa password).
 * Mode supabase: belum aktif, menyusul di tahap migrasi (Supabase Auth + @supabase/ssr).
 */
export async function getProfile(): Promise<Profile | null> {
  if (dataMode() === "supabase") {
    throw new Error("Auth mode supabase belum diaktifkan di tahap ini");
  }
  const uid = (await cookies()).get(COOKIE_SESI)?.value;
  if (!uid) return null;
  const p = await repo().get<Profile>("profiles", uid);
  if (!p || !p.aktif) return null;
  return p;
}

export async function requireProfile(): Promise<Profile> {
  const p = await getProfile();
  if (!p) redirect("/login");
  return p;
}

/** Guard rute: wajib login dan role boleh buka path menu ini. */
export async function requireAccess(href: string): Promise<Profile> {
  const p = await requireProfile();
  if (!canAccess(p.role, href)) {
    redirect(`/dasbor?ditolak=${encodeURIComponent(href)}`);
  }
  return p;
}

export async function cabangList(): Promise<Cabang[]> {
  return repo().list<Cabang>("cabang");
}

/** Cabang aktif: dari cookie, kalau tidak valid -> cabang pertama. */
export async function getCabangAktif(): Promise<Cabang | null> {
  const list = await cabangList();
  if (list.length === 0) return null;
  const id = (await cookies()).get(COOKIE_CABANG)?.value;
  return list.find((c) => c.id === id) ?? list[0];
}

export const cookieSesi = async (uid: string) => {
  (await cookies()).set(COOKIE_SESI, uid, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: maxAge(),
  });
};

export const hapusCookieSesi = async () => {
  const jar = await cookies();
  jar.delete(COOKIE_SESI);
  jar.delete(COOKIE_CABANG);
};

export const cookieCabang = async (cabangId: string) => {
  (await cookies()).set(COOKIE_CABANG, cabangId, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: maxAge(),
  });
};

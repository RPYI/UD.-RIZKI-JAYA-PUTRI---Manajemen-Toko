import "server-only";

import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { dataMode, repo } from "@/lib/data";
import { supabaseServer } from "@/lib/supabase/server";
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
 * Mode supabase: user dari Supabase Auth, profil diambil dari tabel profiles (id = auth user id).
 */
// cache(): layout + page sama-sama minta profil dalam satu request -> cukup 1 getUser + 1 query.
async function muatProfile(): Promise<Profile | null> {
  if (dataMode() === "supabase") {
    const sb = await supabaseServer();
    const {
      data: { user },
    } = await sb.auth.getUser();
    if (!user) return null;
    const { data } = await sb.from("profiles").select("*").eq("id", user.id).maybeSingle();
    const p = data as Profile | null;
    return p && p.aktif ? p : null;
  }
  const uid = (await cookies()).get(COOKIE_SESI)?.value;
  if (!uid) return null;
  const p = await repo().get<Profile>("profiles", uid);
  if (!p || !p.aktif) return null;
  return p;
}

export const getProfile = cache(muatProfile);

export async function requireProfile(): Promise<Profile> {
  const p = await getProfile();
  if (!p) redirect("/login");
  return p;
}

/** Guard rute: wajib login dan role boleh buka path menu ini. */
export async function requireAccess(href: string): Promise<Profile> {
  const p = await requireProfile();
  if (!canAccess(p.role, href)) {
    redirect(`/403?dari=${encodeURIComponent(href)}`);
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

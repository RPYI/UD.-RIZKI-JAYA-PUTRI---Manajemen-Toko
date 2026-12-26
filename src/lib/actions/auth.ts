"use server";

import { redirect } from "next/navigation";
import { dataMode, repo } from "@/lib/data";
import { cookieSesi, hapusCookieSesi, cookieCabang } from "@/lib/auth";
import type { Cabang, Profile } from "@/lib/types";

/** Login switcher mode lokal: pilih salah satu akun demo. */
export async function loginSebagai(uid: string) {
  const p = await repo().get<Profile>("profiles", uid);
  if (!p || !p.aktif) redirect("/login?error=akun");
  await cookieSesi(p.id);
  redirect("/dasbor");
}

/** Login email + password (mode lokal: password seed). */
export async function loginPassword(formData: FormData) {
  if (dataMode() === "supabase") redirect("/login?error=mode");
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const list = await repo().list<Profile>("profiles");
  const p = list.find((x) => (x.email ?? "").toLowerCase() === email);
  if (!p || !p.aktif || p.password !== password) redirect("/login?error=1");
  await cookieSesi(p.id);
  redirect("/dasbor");
}

export async function logout() {
  await hapusCookieSesi();
  redirect("/login");
}

export async function pilihCabang(cabangId: string) {
  const c = await repo().get<Cabang>("cabang", cabangId);
  if (c) await cookieCabang(c.id);
}

/** Dipakai form <select> di topbar. */
export async function pilihCabangForm(formData: FormData) {
  const id = String(formData.get("cabang_id") ?? "");
  if (id) await pilihCabang(id);
}

"use server";

import { redirect } from "next/navigation";
import { dataMode, repo } from "@/lib/data";
import { cookieSesi, hapusCookieSesi, cookieCabang } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase/server";
import type { Cabang, Profile } from "@/lib/types";

/** Login switcher mode lokal: pilih salah satu akun demo. */
export async function loginSebagai(uid: string) {
  if (dataMode() === "supabase") redirect("/login");
  const p = await repo().get<Profile>("profiles", uid);
  if (!p || !p.aktif) redirect("/login?error=akun");
  await cookieSesi(p.id);
  redirect("/dasbor");
}

/** Login email + password (mode lokal: password seed). */
export async function loginPassword(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (dataMode() === "supabase") {
    const sb = await supabaseServer();
    const { error } = await sb.auth.signInWithPassword({ email, password });
    if (error) redirect("/login?error=1");
    redirect("/dasbor");
  }

  const list = await repo().list<Profile>("profiles");
  const p = list.find((x) => (x.email ?? "").toLowerCase() === email);
  if (!p || !p.aktif || p.password !== password) redirect("/login?error=1");
  await cookieSesi(p.id);
  redirect("/dasbor");
}

export async function logout() {
  if (dataMode() === "supabase") {
    const sb = await supabaseServer();
    await sb.auth.signOut();
  }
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

"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { repo } from "@/lib/data";
import { requireAccess } from "@/lib/auth";
import { canManageExpenses } from "@/lib/permissions";

export interface FormState {
  error: string;
}

async function guard() {
  const p = await requireAccess("/admin/expenses");
  if (!canManageExpenses(p.role)) redirect("/403?dari=" + encodeURIComponent("/admin/expenses"));
  return p;
}

/** Simpan biaya operasional (baru kalau tanpa id, ubah kalau ada id). */
export async function simpanBiaya(_prev: FormState, formData: FormData): Promise<FormState> {
  await guard();
  const id = String(formData.get("id") ?? "").trim();
  const tanggal = String(formData.get("tanggal") ?? "").trim();
  const cabang_id = String(formData.get("cabang_id") ?? "").trim();
  const kategori_biaya_id = String(formData.get("kategori_biaya_id") ?? "").trim();
  const jumlah = Number(String(formData.get("jumlah") ?? "").replace(/[^0-9]/g, ""));
  const keterangan = String(formData.get("keterangan") ?? "").trim();

  if (!tanggal) return { error: "Tanggal wajib diisi." };
  if (!cabang_id) return { error: "Cabang wajib dipilih." };
  if (!kategori_biaya_id) return { error: "Kategori biaya wajib dipilih." };
  if (!jumlah || jumlah <= 0) return { error: "Jumlah harus lebih dari 0." };

  const data = { tanggal, cabang_id, kategori_biaya_id, jumlah, keterangan: keterangan || null };
  const r = repo();
  if (id) await r.update("biaya_operasional", id, data);
  else await r.create("biaya_operasional", { id: "bia-" + Date.now().toString(36), ...data });

  revalidatePath("/admin/expenses");
  revalidatePath("/admin");
  redirect("/admin/expenses");
}

export async function hapusBiaya(id: string) {
  await guard();
  await repo().remove("biaya_operasional", id);
  revalidatePath("/admin/expenses");
  revalidatePath("/admin");
}

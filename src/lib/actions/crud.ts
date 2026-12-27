"use server";

import { revalidatePath } from "next/cache";
import type { TableName } from "@/lib/types";
import { repo } from "@/lib/data";
import { requireAccess } from "@/lib/auth";
import { canManageExpenses, canManageMaster } from "@/lib/permissions";

interface Cfg {
  href: string;
  fields: string[];
  angka?: string[];
  bool?: string[];
}

/** Allowlist tabel yang boleh ditulis lewat UI + field yang diterima. */
const AKSES: Record<string, Cfg> = {
  kategori_produk: { href: "/admin/master/categories", fields: ["nama"] },
  kategori_biaya: { href: "/admin/master/expense-categories", fields: ["nama"] },
  supplier: { href: "/admin/master/suppliers", fields: ["nama", "kontak", "telepon", "alamat", "catatan"] },
  cabang: { href: "/admin/master/branches", fields: ["kode", "nama", "alamat", "telepon", "aktif"], bool: ["aktif"] },
  produk: {
    href: "/admin/master/products",
    fields: ["kode", "nama", "kategori_id", "satuan", "hpp", "harga_jual", "stok_min", "aktif"],
    angka: ["hpp", "harga_jual", "stok_min"],
    bool: ["aktif"],
  },
  pelanggan: { href: "/admin/master/customers", fields: ["nama", "telepon", "alamat", "catatan"] },
  biaya_operasional: {
    href: "/admin/expenses",
    fields: ["tanggal", "kategori_biaya_id", "cabang_id", "jumlah", "keterangan"],
    angka: ["jumlah"],
  },
};

async function cekAkses(table: string): Promise<Cfg & { table: TableName }> {
  const cfg = AKSES[table];
  if (!cfg) throw new Error("Tabel tidak dikenal: " + table);
  const p = await requireAccess(cfg.href);
  const boleh =
    table === "biaya_operasional" ? canManageExpenses(p.role) : canManageMaster(p.role, cfg.href);
  if (!boleh) throw new Error("Role ini hanya boleh lihat");
  return { ...cfg, table: table as TableName };
}

function bacaForm(cfg: Cfg, formData: FormData) {
  const data: Record<string, unknown> = {};
  for (const f of cfg.fields) {
    if (cfg.bool?.includes(f)) {
      data[f] = formData.get(f) === "on";
      continue;
    }
    if (!formData.has(f)) continue;
    const raw = String(formData.get(f) ?? "").trim();
    if (cfg.angka?.includes(f)) {
      data[f] = Number(raw.replace(/[^0-9.-]/g, "")) || 0;
    } else {
      data[f] = raw === "" ? null : raw;
    }
  }
  return data;
}

export async function simpanRow(table: string, formData: FormData) {
  const cfg = await cekAkses(table);
  const data = bacaForm(cfg, formData);
  if (table === "biaya_operasional") {
    if (!data.tanggal) throw new Error("Tanggal wajib diisi");
    if (!data.jumlah || Number(data.jumlah) <= 0) throw new Error("Jumlah biaya harus lebih dari 0");
  } else if (!data.nama && !data.kode) {
    throw new Error("Nama atau kode wajib diisi");
  }
  const id = String(formData.get("id") ?? "");
  const r = repo();
  if (id) {
    await r.update(cfg.table, id, data);
  } else {
    const baru = table.slice(0, 3) + "-" + Date.now().toString(36);
    await r.create(cfg.table, { id: baru, ...data });
  }
  revalidatePath(cfg.href);
}

export async function hapusRow(table: string, id: string) {
  const cfg = await cekAkses(table);
  await repo().remove(cfg.table, id);
  revalidatePath(cfg.href);
}

export async function hapusBanyak(table: string, ids: string[]) {
  const cfg = await cekAkses(table);
  const r = repo();
  for (const id of ids) await r.remove(cfg.table, id);
  revalidatePath(cfg.href);
}

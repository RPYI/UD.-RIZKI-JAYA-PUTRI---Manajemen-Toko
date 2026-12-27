import { canViewCost, isReadOnly } from "./rbac";
import type { Role } from "@/lib/types";

export { canViewCost };

/** Role yang boleh tambah/ubah/hapus data master (readOnly di menu = tidak boleh). */
export function canManageMaster(role: Role, href: string): boolean {
  return !isReadOnly(role, href);
}

/** Biaya operasional: hanya owner dan admin keuangan. */
export function canManageExpenses(role: Role): boolean {
  return role === "owner" || role === "keuangan";
}

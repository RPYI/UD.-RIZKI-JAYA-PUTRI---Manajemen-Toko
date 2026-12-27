import { CAN_SEE_COST, isReadOnly } from "./rbac";
import type { Role } from "./types";

/** Role yang boleh melihat HPP / harga beli (kasir & supervisor tidak). */
export function canViewCost(role: Role): boolean {
  return CAN_SEE_COST.includes(role);
}

/** Role yang boleh tambah/ubah/hapus data master (readOnly di menu = tidak boleh). */
export function canManageMaster(role: Role, href: string): boolean {
  return !isReadOnly(role, href);
}

/** Biaya operasional: hanya owner dan admin keuangan. */
export function canManageExpenses(role: Role): boolean {
  return role === "owner" || role === "keuangan";
}

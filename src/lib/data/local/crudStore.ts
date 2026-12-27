import "server-only";

import { localRepo } from "../local";
import type { CrudStore } from "../contracts";
import type { Row, TableName } from "@/lib/types";

/**
 * Adapter CRUD untuk mode local.
 * Penyimpanan: file JSON `.data/db.json` di server (persisten antar restart),
 * bukan localStorage browser, karena halaman dasbor dirender di server dan
 * ikut membaca tabel yang sama. Kontraknya sama persis dengan adapter Supabase,
 * jadi ganti mode cukup lewat env DATA_MODE.
 */
export const crudStore: CrudStore = {
  list: <T = Row>(table: TableName) => localRepo.list<T>(table),
  get: <T = Row>(table: TableName, id: string) => localRepo.get<T>(table, id),
  getById: <T = Row>(table: TableName, id: string) => localRepo.getById<T>(table, id),
  create: <T = Row>(table: TableName, data: Record<string, unknown>) =>
    localRepo.create<T>(table, data),
  update: <T = Row>(table: TableName, id: string, patch: Record<string, unknown>) =>
    localRepo.update<T>(table, id, patch),
  remove: (table: TableName, id: string) => localRepo.remove(table, id),
  resetSeed: () => localRepo.resetSeed(),
};

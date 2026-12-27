import "server-only";

import { localRepo } from "./local";
import { supabaseRepo } from "./supabase";
import type { DataMode, Repo } from "./contracts";

/** DATA_MODE diutamakan; NEXT_PUBLIC_DATA_MODE dipakai kalau itu kosong. */
export function dataMode(): DataMode {
  const mode = process.env.DATA_MODE || process.env.NEXT_PUBLIC_DATA_MODE;
  return mode === "supabase" ? "supabase" : "local";
}

/** Repo aktif sesuai env DATA_MODE. */
export function repo(): Repo {
  return dataMode() === "supabase" ? supabaseRepo : localRepo;
}

export type { DataMode, Repo };

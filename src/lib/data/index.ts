import "server-only";

import { localRepo } from "./local";
import { supabaseRepo } from "./supabase";
import type { DataMode, Repo } from "./types";

export function dataMode(): DataMode {
  return process.env.DATA_MODE === "supabase" ? "supabase" : "local";
}

/** Repo aktif sesuai env DATA_MODE. */
export function repo(): Repo {
  return dataMode() === "supabase" ? supabaseRepo : localRepo;
}

export type { DataMode, Repo };

import { NextResponse } from "next/server";
import { dataMode, repo } from "@/lib/data";
import { TABLES } from "@/lib/types";

export const dynamic = "force-dynamic";

/** Cek cepat data layer: mode aktif + jumlah baris tiap tabel. */
export async function GET() {
  const mode = dataMode();
  // Mode supabase: endpoint publik, jadi cukup lapor mode hidup tanpa isi data klien.
  if (mode === "supabase") return NextResponse.json({ ok: true, mode });
  try {
    const r = repo();
    const counts: Record<string, number> = {};
    for (const t of TABLES) counts[t] = (await r.list(t)).length;
    return NextResponse.json({ ok: true, mode, counts });
  } catch (err) {
    return NextResponse.json(
      { ok: false, mode, error: err instanceof Error ? err.message : String(err) },
      { status: 500 },
    );
  }
}

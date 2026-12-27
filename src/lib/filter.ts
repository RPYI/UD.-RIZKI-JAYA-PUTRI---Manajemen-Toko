/** Filter laporan standar: rentang tanggal + cabang, dibaca dari query string. */
export interface Filter {
  dari: string;
  sampai: string;
  cabang: string;
}

type SP = Record<string, string | string[] | undefined>;

function ambil(sp: SP, key: string) {
  const v = sp[key];
  return (Array.isArray(v) ? v[0] : v) ?? "";
}

export async function bacaFilter(sp: Promise<SP>): Promise<Filter> {
  const s = await sp;
  return { dari: ambil(s, "dari"), sampai: ambil(s, "sampai"), cabang: ambil(s, "cabang") };
}

/** true kalau tanggal masuk rentang filter (string YYYY-MM-DD). */
export function cocok(tanggal: string, f: Filter, cabangId?: string | null) {
  const t = String(tanggal ?? "").slice(0, 10);
  if (f.dari && t < f.dari) return false;
  if (f.sampai && t > f.sampai) return false;
  if (f.cabang && cabangId && cabangId !== f.cabang) return false;
  return true;
}

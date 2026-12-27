import { Filter } from "lucide-react";
import type { Cabang } from "@/lib/types";

export interface NilaiFilter {
  dari?: string;
  sampai?: string;
  cabang?: string;
}

/** Toolbar filter GET standar: rentang tanggal + cabang + input tambahan. */
export function FilterBar({
  action,
  cabang,
  nilai,
  children,
  pakaiCabang = true,
}: {
  action: string;
  cabang: Cabang[];
  nilai: NilaiFilter;
  children?: React.ReactNode;
  pakaiCabang?: boolean;
}) {
  const kelas = "h-9 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-700";
  return (
    <form method="get" action={action} className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-sm print:hidden">
      <Filter className="size-4 text-slate-400" />
      <input type="date" name="dari" defaultValue={nilai.dari ?? ""} aria-label="Dari tanggal" className={kelas} />
      <input type="date" name="sampai" defaultValue={nilai.sampai ?? ""} aria-label="Sampai tanggal" className={kelas} />
      {pakaiCabang && (
        <select name="cabang" defaultValue={nilai.cabang ?? ""} aria-label="Cabang" className={kelas}>
          <option value="">Cabang: semua</option>
          {cabang.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nama}
            </option>
          ))}
        </select>
      )}
      {children}
      <button type="submit" className="h-9 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-600 hover:bg-slate-50">
        Terapkan
      </button>
    </form>
  );
}

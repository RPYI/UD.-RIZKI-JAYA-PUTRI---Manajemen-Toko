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
  const kelas =
    "h-9 rounded-lg border border-line bg-slate-50 px-2.5 text-xs font-medium text-slate-700 focus:border-brand focus:outline-none";
  const adaNilai = Boolean(nilai.dari || nilai.sampai || nilai.cabang);
  return (
    <form
      method="get"
      action={action}
      className="no-print flex flex-wrap items-center gap-2 rounded-xl border border-line bg-surface p-3 shadow-sm"
    >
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
      <button
        type="submit"
        className="h-9 rounded-lg bg-brand px-3.5 text-xs font-semibold text-white hover:bg-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30"
      >
        Terapkan
      </button>
      {adaNilai && (
        <a
          href={action}
          className="flex h-9 items-center rounded-lg px-2.5 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-700"
        >
          Reset
        </a>
      )}
    </form>
  );
}

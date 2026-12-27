"use client";

import { useState } from "react";

/**
 * Input nominal Rupiah: tampilan ribuan otomatis (display),
 * nilai mentah angka dibawa input hidden (raw) supaya parsing server aman.
 */
export function CurrencyInput({
  id,
  name,
  nilai,
  wajib,
  autoFocus,
}: {
  id: string;
  name: string;
  nilai?: number | string;
  wajib?: boolean;
  autoFocus?: boolean;
}) {
  const [teks, setTeks] = useState(() => {
    const n = Number(nilai) || 0;
    return n ? new Intl.NumberFormat("id-ID").format(n) : "";
  });
  const mentah = teks.replace(/[^0-9]/g, "");
  return (
    <>
      <div className="relative">
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs text-ink-muted">
          Rp
        </span>
        <input
          id={id}
          inputMode="numeric"
          value={teks}
          autoFocus={autoFocus}
          onChange={(e) =>
            setTeks(
              e.target.value
                .replace(/[^0-9]/g, "")
                .replace(/\B(?=(\d{3})+(?!\d))/g, "."),
            )
          }
          required={wajib}
          className="angka h-10 w-full rounded-lg border border-line bg-surface pl-9 pr-3 text-right text-sm tabular-nums text-slate-800 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
        />
      </div>
      <input type="hidden" name={name} value={mentah} />
    </>
  );
}

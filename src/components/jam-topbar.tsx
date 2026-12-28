"use client";

import { useEffect, useState } from "react";

/**
 * Jam topbar dipisah supaya tick 1 detik hanya me-render komponen ini,
 * bukan seluruh AppShell (sidebar, breadcrumb, isi halaman).
 */
export function JamTopbar() {
  const [jam, setJam] = useState("");
  useEffect(() => {
    const tick = () =>
      setJam(
        new Date().toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }),
      );
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  return <span className="angka font-mono tabular-nums text-slate-700">{jam || "--:--:--"}</span>;
}

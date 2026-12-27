"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";

type Jenis = "sukses" | "gagal";
interface Item {
  id: number;
  pesan: string;
  jenis: Jenis;
}

/** Panggil dari komponen client mana pun: toast("Data tersimpan"). */
export function toast(pesan: string, jenis: Jenis = "sukses") {
  window.dispatchEvent(new CustomEvent("ts-toast", { detail: { pesan, jenis } }));
}

export function Toaster() {
  const [items, setItems] = useState<Item[]>([]);

  useEffect(() => {
    function dengar(e: Event) {
      const detail = (e as CustomEvent<{ pesan: string; jenis: Jenis }>).detail;
      const id = Date.now() + Math.random();
      setItems((s) => [...s, { id, pesan: detail.pesan, jenis: detail.jenis }]);
      setTimeout(() => setItems((s) => s.filter((t) => t.id !== id)), 3000);
    }
    window.addEventListener("ts-toast", dengar);
    return () => window.removeEventListener("ts-toast", dengar);
  }, []);

  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-60 flex flex-col gap-2">
      {items.map((t) => (
        <div
          key={t.id}
          role="status"
          className={
            "flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium shadow-lg " +
            (t.jenis === "sukses"
              ? "border-emerald-200 bg-surface text-emerald-700"
              : "border-red-200 bg-surface text-red-700")
          }
        >
          {t.jenis === "sukses" ? (
            <CheckCircle2 className="size-4" />
          ) : (
            <XCircle className="size-4" />
          )}
          {t.pesan}
        </div>
      ))}
    </div>
  );
}

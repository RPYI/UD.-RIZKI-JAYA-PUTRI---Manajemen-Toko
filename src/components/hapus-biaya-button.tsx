"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { hapusBiaya } from "@/lib/actions/biaya";
import { toast } from "@/components/toast";

export function HapusBiayaButton({ id, label }: { id: string; label: string }) {
  const [tanya, setTanya] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();

  function ya() {
    start(async () => {
      try {
        await hapusBiaya(id);
        setTanya(false);
        toast("Biaya " + label + " dihapus");
        router.refresh();
      } catch (e) {
        toast(e instanceof Error ? e.message : "Gagal menghapus", "gagal");
      }
    });
  }

  return (
    <>
      <button
        onClick={() => setTanya(true)}
        aria-label={"Hapus biaya " + label}
        className="inline-flex size-8 items-center justify-center rounded-md text-slate-500 hover:bg-red-50 hover:text-red-600"
      >
        <Trash2 className="size-4" />
      </button>

      {tanya && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-sm rounded-xl bg-white p-5 shadow-xl">
            <h3 className="text-sm font-semibold text-slate-900">Hapus biaya operasional?</h3>
            <p className="mt-1 text-xs text-slate-500">
              Data biaya {label} akan dihapus permanen dari data lokal.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                onClick={() => setTanya(false)}
                className="h-9 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                onClick={ya}
                disabled={pending}
                className="h-9 rounded-lg bg-red-600 px-4 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {pending ? "Menghapus..." : "Hapus"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

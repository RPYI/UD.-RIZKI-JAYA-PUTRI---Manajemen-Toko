"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { simpanPengaturanApp, simpanPengaturanToko } from "@/lib/actions/pengaturan";
import { toast } from "@/components/toast";

export interface Field {
  name: string;
  label: string;
  type?: "text" | "textarea" | "number";
  suffix?: string;
}

/** Form pengaturan sederhana: nilai awal dari tabel pengaturan (key: app / toko). */
export function PengaturanForm({
  jenis,
  fields,
  nilai,
}: {
  jenis: "app" | "toko";
  fields: Field[];
  nilai: Record<string, unknown>;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [data, setData] = useState<Record<string, string>>(() => {
    const out: Record<string, string> = {};
    for (const f of fields) out[f.name] = nilai[f.name] === undefined || nilai[f.name] === null ? "" : String(nilai[f.name]);
    return out;
  });
  const kelas = "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:outline-none";

  function simpan() {
    start(async () => {
      try {
        const kirim: Record<string, unknown> = {};
        for (const f of fields) kirim[f.name] = f.type === "number" ? Number(data[f.name]) || 0 : data[f.name];
        if (jenis === "app") await simpanPengaturanApp(kirim);
        else await simpanPengaturanToko(kirim);
        toast("Pengaturan tersimpan");
        router.refresh();
      } catch (e) {
        toast(e instanceof Error ? e.message : "Gagal menyimpan pengaturan", "gagal");
      }
    });
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="space-y-3">
        {fields.map((f) => (
          <div key={f.name}>
            <label className="mb-1 block text-xs font-medium text-slate-600">{f.label}</label>
            {f.type === "textarea" ? (
              <textarea rows={3} className={kelas} value={data[f.name]} onChange={(e) => setData({ ...data, [f.name]: e.target.value })} />
            ) : (
              <div className="flex items-center gap-2">
                <input
                  className={kelas}
                  type={f.type === "number" ? "number" : "text"}
                  value={data[f.name]}
                  onChange={(e) => setData({ ...data, [f.name]: e.target.value })}
                />
                {f.suffix && <span className="text-xs text-slate-500">{f.suffix}</span>}
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="mt-4 flex justify-end">
        <button onClick={simpan} disabled={pending} className="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50">
          Simpan Pengaturan
        </button>
      </div>
    </div>
  );
}

"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { hapusUser, simpanUser, type DataUser } from "@/lib/actions/pengaturan";
import { toast } from "@/components/toast";
import type { Profile, Role } from "@/lib/types";

const ROLE: Role[] = ["owner", "keuangan", "gudang", "kasir", "supervisor"];
const KOSONG: DataUser = { nama: "", email: "", role: "kasir", aktif: true, password: "" };

export function UserManager({
  users,
  idSaya,
  mode = "local",
}: {
  users: Profile[];
  idSaya: string;
  mode?: "local" | "supabase";
}) {
  const akunDiAuth = mode === "supabase";
  const router = useRouter();
  const [pending, start] = useTransition();
  const [form, setForm] = useState<DataUser | null>(null);
  const [hapus, setHapus] = useState<Profile | null>(null);
  const kelas = "h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm text-slate-800 focus:outline-none";

  function simpan() {
    if (!form) return;
    start(async () => {
      try {
        await simpanUser(form);
        toast(form.id ? "User diperbarui" : "User ditambahkan");
        setForm(null);
        router.refresh();
      } catch (e) {
        toast(e instanceof Error ? e.message : "Gagal menyimpan user", "gagal");
      }
    });
  }

  function konfirmasiHapus() {
    if (!hapus) return;
    start(async () => {
      try {
        await hapusUser(hapus.id);
        toast("User dihapus");
        setHapus(null);
        router.refresh();
      } catch (e) {
        toast(e instanceof Error ? e.message : "Gagal menghapus user", "gagal");
      }
    });
  }

  return (
    <div className="space-y-4">
      {akunDiAuth && (
        <p className="rounded-lg border border-line bg-blue-50/60 px-3 py-2 text-xs leading-relaxed text-slate-600">
          Akun login dibuat Owner di Supabase Auth (Authentication &gt; Users, tanpa public sign-up).
          Di sini cukup atur nama, role, dan status aktif profil yang sudah terdaftar.
        </p>
      )}

      <div className="flex justify-end">
        <button
          onClick={() => setForm({ ...KOSONG })}
          hidden={akunDiAuth}
          className={`h-11 items-center gap-1.5 rounded-lg bg-red-600 px-4 text-sm md:h-9 md:px-3 md:text-xs font-semibold text-white hover:bg-red-700 ${akunDiAuth ? "hidden" : "inline-flex"}`}
        >
          <Plus className="size-4" /> Tambah User
        </button>
      </div>

      <div className="hidden overflow-x-auto rounded-xl border border-line bg-surface shadow-sm md:block">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-3 py-2.5">Nama</th>
              <th className="px-3 py-2.5">Email</th>
              <th className="px-3 py-2.5">Role</th>
              <th className="px-3 py-2.5">Status</th>
              <th className="px-3 py-2.5 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((u) => (
              <tr key={u.id} className="hover:bg-slate-50/60">
                <td className="px-3 py-2.5 font-medium text-slate-800">{u.nama}</td>
                <td className="px-3 py-2.5 text-slate-600">{u.email ?? "-"}</td>
                <td className="px-3 py-2.5"><span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">{u.role}</span></td>
                <td className="px-3 py-2.5 text-xs">
                  <span className={u.aktif ? "text-emerald-600" : "text-slate-400"}>{u.aktif ? "Aktif" : "Nonaktif"}</span>
                </td>
                <td className="px-3 py-2.5">
                  <div className="flex justify-end gap-1.5">
                    <button
                      onClick={() => setForm({ id: u.id, nama: u.nama, email: u.email ?? "", role: u.role, aktif: u.aktif, password: "" })}
                      className="rounded-md border border-line p-1.5 text-slate-500 hover:bg-slate-50"
                      aria-label="Edit user"
                    >
                      <Pencil className="size-3.5" />
                    </button>
                    <button
                      onClick={() => setHapus(u)}
                      disabled={u.id === idSaya}
                      className={`${akunDiAuth ? "hidden" : ""} rounded-md border border-line p-1.5 text-red-500 hover:bg-red-50 disabled:opacity-30`}
                      aria-label="Hapus user"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="space-y-2 md:hidden">
        {users.map((u) => (
          <li key={u.id} className="rounded-xl border border-line bg-surface p-3 shadow-sm">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-800">{u.nama}</p>
                <p className="truncate text-xs text-slate-500">{u.email ?? "-"}</p>
              </div>
              <div className="flex shrink-0 gap-1.5">
                <button
                  onClick={() => setForm({ id: u.id, nama: u.nama, email: u.email ?? "", role: u.role, aktif: u.aktif, password: "" })}
                  className="rounded-lg border border-line p-2.5 text-slate-500 active:bg-slate-50"
                  aria-label="Edit user"
                >
                  <Pencil className="size-4" />
                </button>
                <button
                  onClick={() => setHapus(u)}
                  disabled={u.id === idSaya}
                  className={`${akunDiAuth ? "hidden" : ""} rounded-lg border border-line p-2.5 text-red-500 active:bg-red-50 disabled:opacity-30`}
                  aria-label="Hapus user"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            </div>
            <div className="mt-2 flex items-center gap-2 text-xs">
              <span className="rounded-full bg-blue-50 px-2 py-0.5 font-medium text-blue-700">{u.role}</span>
              <span className={u.aktif ? "text-emerald-600" : "text-slate-400"}>{u.aktif ? "Aktif" : "Nonaktif"}</span>
            </div>
          </li>
        ))}
      </ul>

      {form && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-xl bg-surface p-5 shadow-xl">
            <h2 className="mb-4 text-base font-semibold text-slate-800">{form.id ? "Edit User" : "Tambah User"}</h2>
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">Nama</label>
                <input className={kelas} value={form.nama} onChange={(e) => setForm({ ...form, nama: e.target.value })} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">Email</label>
                <input className={kelas} type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">Role</label>
                <select className={kelas} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })}>
                  {ROLE.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </div>
              {!akunDiAuth && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Password {form.id ? "(kosongkan kalau tidak ganti)" : ""}
                  </label>
                  <input className={kelas} type="text" value={form.password ?? ""} onChange={(e) => setForm({ ...form, password: e.target.value })} />
                </div>
              )}
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input type="checkbox" checked={form.aktif} onChange={(e) => setForm({ ...form, aktif: e.target.checked })} />
                Aktif
              </label>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button onClick={() => setForm(null)} className="rounded-lg border border-line px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50">
                Batal
              </button>
              <button onClick={simpan} disabled={pending} className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
                Simpan
              </button>
            </div>
          </div>
        </div>
      )}

      {hapus && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-sm rounded-xl bg-surface p-5 shadow-xl">
            <h2 className="text-base font-semibold text-slate-800">Hapus user?</h2>
            <p className="mt-1 text-sm text-slate-600">{hapus.nama} tidak bisa login lagi setelah dihapus.</p>
            <div className="mt-5 flex justify-end gap-2">
              <button onClick={() => setHapus(null)} className="rounded-lg border border-line px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50">
                Batal
              </button>
              <button onClick={konfirmasiHapus} disabled={pending} className="rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50">
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

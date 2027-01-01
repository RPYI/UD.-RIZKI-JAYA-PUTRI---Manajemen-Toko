import { PageHeader } from "@/components/page-header";
import { UserManager } from "@/components/user-manager";
import { requireAccess } from "@/lib/auth";
import { dataMode, repo } from "@/lib/data";
import type { Profile } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function UsersPage() {
  const p = await requireAccess("/admin/settings/users");
  const users = await repo().list<Profile>("profiles");

  return (
    <div className="space-y-4">
      <PageHeader judul="Manajemen User" deskripsi="Kelola akun dan role: owner, keuangan, gudang, kasir, supervisor." />
      <UserManager users={users} idSaya={p.id} mode={dataMode()} />
    </div>
  );
}

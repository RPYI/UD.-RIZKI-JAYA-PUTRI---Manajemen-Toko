import { AppShell } from "@/components/app-shell";
import { cabangList, getCabangAktif, requireProfile } from "@/lib/auth";
import { menuFor } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireProfile();
  const [cabang, aktif] = await Promise.all([cabangList(), getCabangAktif()]);

  return (
    <AppShell
      nama={profile.nama}
      role={profile.role}
      menu={menuFor(profile.role)}
      cabangList={cabang}
      cabangAktif={aktif}
    >
      {children}
    </AppShell>
  );
}

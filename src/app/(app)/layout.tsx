import { AppShell } from "@/components/app-shell";
import { ambilAlert } from "@/lib/alert";
import { cabangList, getCabangAktif, requireProfile } from "@/lib/auth";
import { menuFor } from "@/lib/rbac";
import { dataMode } from "@/lib/data";

export const dynamic = "force-dynamic";

const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const BULAN = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireProfile();
  const [cabang, aktif] = await Promise.all([cabangList(), getCabangAktif()]);
  const alert = await ambilAlert(aktif?.id);

  const d = new Date();
  const tanggal = HARI[d.getDay()] + ", " + d.getDate() + " " + BULAN[d.getMonth()] + " " + d.getFullYear();

  return (
    <AppShell
      nama={profile.nama}
      role={profile.role}
      menu={menuFor(profile.role)}
      cabangList={cabang}
      cabangAktif={aktif}
      alert={alert}
      tanggal={tanggal}
      mode={dataMode()}
    >
      {children}
    </AppShell>
  );
}

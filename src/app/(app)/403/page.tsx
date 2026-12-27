import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { requireProfile } from "@/lib/auth";
import { defaultRouteForRole, ROLE_LABEL } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export default async function AksesDitolakPage({
  searchParams,
}: {
  searchParams: Promise<{ dari?: string }>;
}) {
  const profile = await requireProfile();
  const { dari } = await searchParams;

  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-3 rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
      <ShieldAlert className="size-10 text-rose-500" />
      <p className="text-sm font-medium text-rose-600">403</p>
      <h1 className="text-xl font-semibold text-slate-900">Akses Ditolak</h1>
      <p className="text-sm text-slate-500">
        Role <span className="font-medium text-slate-700">{ROLE_LABEL[profile.role]}</span> tidak
        punya akses ke halaman ini
        {dari && (
          <>
            {" "}
            (<span className="font-mono text-xs">{dari}</span>)
          </>
        )}
        .
      </p>
      <Button asChild className="mt-2">
        <Link href={defaultRouteForRole(profile.role)}>
          Kembali ke {profile.role === "kasir" ? "Kasir (POS)" : "Dasbor"}
        </Link>
      </Button>
    </div>
  );
}

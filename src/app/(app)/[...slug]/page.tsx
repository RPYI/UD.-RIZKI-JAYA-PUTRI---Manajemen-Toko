import { notFound } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { requireAccess } from "@/lib/auth";
import { ALL_MENU_ITEMS, isReadOnly } from "@/lib/rbac";

export const dynamic = "force-dynamic";

/** Halaman placeholder untuk menu yang modulnya belum dibuat (Tahap 3+). */
export default async function ModulPage({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}) {
  const { slug } = await params;
  const href = "/" + slug.join("/");
  const item = ALL_MENU_ITEMS.find((i) => i.href === href);
  if (!item) notFound();

  const profile = await requireAccess(href);
  const readOnly = isReadOnly(profile.role, href);

  return (
    <Card className="max-w-xl">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {item.label}
          {readOnly && <Badge>hanya lihat</Badge>}
        </CardTitle>
        <CardDescription>
          Halaman ini masih placeholder. Modul {item.label.toLowerCase()} dibuat di tahap berikutnya.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-1 text-sm text-slate-600">
        <p>Path: <span className="font-mono">{href}</span></p>
        <p>Role: <span className="font-mono">{profile.role}</span></p>
      </CardContent>
    </Card>
  );
}

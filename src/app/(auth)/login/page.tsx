import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { loginPassword, loginSebagai } from "@/lib/actions/auth";
import { COOKIE_SESI } from "@/lib/auth";
import { dataMode, repo } from "@/lib/data";
import { ROLE_LABEL } from "@/lib/rbac";
import type { Profile } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const mode = dataMode();
  if (mode === "local" && (await cookies()).get(COOKIE_SESI)?.value) redirect("/dasbor");

  const akun = mode === "local" ? await repo().list<Profile>("profiles") : [];
  const demo = akun.filter((a) => a.aktif);

  return (
    <main className="flex flex-1 items-center justify-center bg-slate-50 p-4">
      <div className="w-full max-w-md space-y-4">
        <div className="text-center">
          <h1 className="text-2xl font-semibold text-slate-900">Toko Syad</h1>
          <p className="text-sm text-slate-500">Manajemen toko, gudang, kasir, keuangan</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Masuk</CardTitle>
            <CardDescription>
              {mode === "local"
                ? "Pakai akun demo di bawah, atau email + password seed."
                : "Masuk dengan akun yang dibuat admin di Supabase Auth."}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {error && (
              <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
                Email atau password salah.
              </p>
            )}
            <form action={loginPassword} className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input id="email" name="email" type="email" placeholder="nama@tokosyad.id" required />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <Input id="password" name="password" type="password" required />
              </div>
              <Button type="submit" className="w-full">
                <LogIn /> Masuk
              </Button>
            </form>
          </CardContent>
        </Card>

        {demo.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Masuk cepat (mode lokal)</CardTitle>
              <CardDescription>Password semua akun demo: demo123</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-2">
              {demo.map((a) => (
                <form key={a.id} action={loginSebagai.bind(null, a.id)}>
                  <Button type="submit" variant="outline" className="w-full justify-between">
                    <span>{a.nama}</span>
                    <Badge>{ROLE_LABEL[a.role]}</Badge>
                  </Button>
                </form>
              ))}
            </CardContent>
          </Card>
        )}
      </div>
    </main>
  );
}

import { ringkas } from "./ringkas";

export const dynamic = "force-dynamic";

export default async function DasborPage({
  searchParams,
}: {
  searchParams: Promise<{ ditolak?: string }>;
}) {
  const { ditolak } = await searchParams;
  const { kartu } = await ringkas();

  return (
    <div className="space-y-4">
      {ditolak && (
        <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          Role kamu tidak punya akses ke <span className="font-mono">{ditolak}</span>.
        </p>
      )}
      <h1 className="text-xl font-semibold text-slate-900">Dasbor</h1>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kartu.map((k) => (
          <div key={k.label} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs text-slate-500">{k.label}</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900">{k.nilai}</p>
            {k.catatan && <p className="mt-1 text-xs text-slate-400">{k.catatan}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}

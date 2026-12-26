export function PageHeader({
  judul,
  deskripsi,
  kanan,
}: {
  judul: string;
  deskripsi?: string;
  kanan?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-2">
      <div>
        <h2 className="text-lg font-semibold tracking-tight text-slate-900">{judul}</h2>
        {deskripsi && <p className="text-sm text-slate-500">{deskripsi}</p>}
      </div>
      {kanan}
    </div>
  );
}

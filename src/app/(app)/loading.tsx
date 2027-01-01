/** Skeleton saat pindah halaman (mode supabase: render server butuh 1-3 detik). */
export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Memuat halaman" className="space-y-4 p-4 sm:p-6">
      <div className="h-5 w-48 animate-pulse rounded bg-line" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-24 animate-pulse rounded-xl border border-line bg-surface" />
        ))}
      </div>
      <div className="h-64 animate-pulse rounded-xl border border-line bg-surface" />
    </div>
  );
}

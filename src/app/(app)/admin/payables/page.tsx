import { PageHeader } from "@/components/page-header";
import { LaporanTabel } from "@/components/laporan-tabel";
import { TombolBayar } from "@/components/tombol-bayar";
import { requireAccess } from "@/lib/auth";
import { repo } from "@/lib/data";
import { isReadOnly } from "@/lib/rbac";
import type { Hutang, PembayaranHutang, Supplier } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function PayablesPage() {
  const p = await requireAccess("/admin/payables");
  const ro = isReadOnly(p.role, "/admin/payables");
  const r = repo();
  const [hutang, bayar, supplier] = await Promise.all([
    r.list<Hutang>("hutang"),
    r.list<PembayaranHutang>("pembayaran_hutang"),
    r.list<Supplier>("supplier"),
  ]);
  const namaSupplier = new Map(supplier.map((s) => [s.id, s.nama]));
  const terbayar = new Map<string, number>();
  for (const b of bayar) terbayar.set(b.hutang_id, (terbayar.get(b.hutang_id) ?? 0) + (Number(b.jumlah) || 0));

  const hariIni = new Date().toLocaleDateString("en-CA");
  const rows = hutang.map((h) => {
    const dibayar = terbayar.get(h.id) ?? 0;
    const sisa = Math.max((Number(h.jumlah) || 0) - dibayar, 0);
    return {
      id: h.id,
      supplier: namaSupplier.get(h.supplier_id) ?? "-",
      sumber: h.sumber === "saldo_awal" ? "Saldo awal" : "Pembelian",
      tanggal: h.tanggal,
      jumlah: h.jumlah,
      dibayar,
      sisa,
      jatuh_tempo: h.jatuh_tempo,
      status: sisa <= 0 ? "Lunas" : h.jatuh_tempo && h.jatuh_tempo < hariIni ? "Jatuh tempo" : "Belum lunas",
    };
  });

  const totalSisa = rows.reduce((a, x) => a + x.sisa, 0);

  return (
    <div className="space-y-4">
      <PageHeader judul="Daftar Hutang Supplier" deskripsi="Catat cicilan atau pelunasan hutang." />
      <LaporanTabel
        judul="Hutang Supplier"
        namaFile="hutang-supplier"
        ringkasan={[
          { label: "Total sisa hutang", value: "Rp " + new Intl.NumberFormat("id-ID").format(totalSisa) },
          { label: "Jumlah hutang", value: String(rows.length) },
        ]}
        kolom={[
          { key: "supplier", label: "Supplier" },
          { key: "sumber", label: "Sumber" },
          { key: "tanggal", label: "Tanggal", format: "tanggal" },
          { key: "jumlah", label: "Jumlah", format: "rupiah" },
          { key: "dibayar", label: "Dibayar", format: "rupiah" },
          { key: "sisa", label: "Sisa", format: "rupiah" },
          { key: "jatuh_tempo", label: "Jatuh Tempo", format: "tanggal" },
          { key: "status", label: "Status" },
        ]}
        baris={rows}
      />

      {!ro && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="mb-3 text-sm font-semibold text-slate-800">Bayar hutang</h2>
          <div className="space-y-2">
            {rows
              .filter((x) => x.sisa > 0)
              .map((x) => (
                <div key={x.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 px-3 py-2">
                  <span className="text-xs text-slate-600">
                    <span className="font-medium text-slate-800">{x.supplier}</span> · sisa Rp{" "}
                    {new Intl.NumberFormat("id-ID").format(x.sisa)}
                  </span>
                  <TombolBayar jenis="bayar-hutang" id={x.id} sisa={x.sisa} label={"hutang " + x.supplier} />
                </div>
              ))}
            {rows.filter((x) => x.sisa > 0).length === 0 && (
              <p className="text-xs text-slate-500">Tidak ada hutang yang perlu dibayar.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

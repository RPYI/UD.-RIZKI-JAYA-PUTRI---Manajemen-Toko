import { redirect } from "next/navigation";

/** Alamat lama biaya operasional: dialihkan ke /admin/expenses. */
export default function BiayaLama() {
  redirect("/admin/expenses");
}

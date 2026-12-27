import { redirect } from "next/navigation";

/** Alamat lama: dialihkan ke /admin/master/suppliers. */
export default function Alih() {
  redirect("/admin/master/suppliers");
}

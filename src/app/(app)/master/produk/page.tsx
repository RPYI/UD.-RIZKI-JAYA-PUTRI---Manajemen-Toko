import { redirect } from "next/navigation";

/** Alamat lama: dialihkan ke /admin/master/products. */
export default function Alih() {
  redirect("/admin/master/products");
}

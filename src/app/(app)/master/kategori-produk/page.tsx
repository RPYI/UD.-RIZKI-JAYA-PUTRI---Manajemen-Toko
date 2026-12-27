import { redirect } from "next/navigation";

/** Alamat lama: dialihkan ke /admin/master/categories. */
export default function Alih() {
  redirect("/admin/master/categories");
}

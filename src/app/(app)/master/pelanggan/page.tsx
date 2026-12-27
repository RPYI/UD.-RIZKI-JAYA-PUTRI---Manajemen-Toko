import { redirect } from "next/navigation";

/** Alamat lama: dialihkan ke /admin/master/customers. */
export default function Alih() {
  redirect("/admin/master/customers");
}

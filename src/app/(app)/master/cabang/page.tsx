import { redirect } from "next/navigation";

/** Alamat lama: dialihkan ke /admin/master/branches. */
export default function Alih() {
  redirect("/admin/master/branches");
}

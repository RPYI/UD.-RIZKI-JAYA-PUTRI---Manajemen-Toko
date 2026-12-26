import { redirect } from "next/navigation";

/** Alamat lama dasbor: dialihkan ke /admin. */
export default function DasborLama() {
  redirect("/admin");
}

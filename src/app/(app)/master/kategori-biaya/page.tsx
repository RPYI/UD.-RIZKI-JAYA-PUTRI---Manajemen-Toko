import { redirect } from "next/navigation";

/** Alamat lama: dialihkan ke /admin/master/expense-categories. */
export default function Alih() {
  redirect("/admin/master/expense-categories");
}

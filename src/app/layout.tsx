import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Toko Syad - Manajemen Toko",
  description:
    "Aplikasi internal manajemen toko, gudang, kasir (POS), dan keuangan Toko Syad",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}

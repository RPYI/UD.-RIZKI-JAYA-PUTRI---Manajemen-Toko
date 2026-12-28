import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // cacheComponents dimatikan: app internal, semua halaman dinamis per user/cabang.
  cacheComponents: false,
  poweredByHeader: false,
  experimental: {
    // import per-ikon lucide supaya bundel dev/prod tidak menarik seluruh ikon
    optimizePackageImports: ["lucide-react"],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

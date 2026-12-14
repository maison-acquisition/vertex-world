import type { NextConfig } from "next";

// Les photos envoyées depuis l'admin VERTEX : en ligne, son stockage Vercel Blob ;
// en local, l'admin lui-même (/uploads). Il faut autoriser ces domaines pour next/image.
const admin = process.env.ADMIN_URL ? new URL(process.env.ADMIN_URL) : null;

const nextConfig: NextConfig = {
  // L'ancienne adresse de la page (« Actualités », renommée « Blog » le 11/12).
  async redirects() {
    return [{ source: "/:locale(fr|ar|en)/actualites", destination: "/:locale/blog", permanent: true }];
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "*.public.blob.vercel-storage.com" },
      ...(admin
        ? [{ protocol: admin.protocol.replace(":", "") as "http" | "https", hostname: admin.hostname, port: admin.port, pathname: "/uploads/**" }]
        : []),
    ],
    // En local seulement, l'admin tourne sur localhost.
    dangerouslyAllowLocalIP: admin?.hostname === "localhost",
  },
};

export default nextConfig;

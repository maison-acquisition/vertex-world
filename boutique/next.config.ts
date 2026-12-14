import type { NextConfig } from "next";

// Les photos ajoutées dans l'admin VERTEX : en ligne, son stockage Vercel Blob ;
// en local, l'admin lui-même (/uploads). Celles de l'import restent dans
// /public/media/products.
const admin = process.env.ADMIN_URL ? new URL(process.env.ADMIN_URL) : null;

// Produits réunis en un seul (variantes refaites le 13/12/2026) : l'ancienne adresse mène au produit gardé.
const REUNIS: Record<string, string> = {
  "tablier-creche-rose-salopette-bicolore-rs-054": "tablier-creche-bleu-salopette-bicolore-bl-066",
  "tablier-primaire-rose-a-capuche-zippe-rs-057": "tablier-primaire-bleu-a-capuche-zippe-bl-052",
  "lunch-bag-stream-on-vs-4699": "lunch-bag-dinosaure-vs-4698",
  "lunch-bag-be-kind-vs-4702": "lunch-bag-dinosaure-vs-4698",
  "lunch-bag-ourson-good-vs-4704": "lunch-bag-dinosaure-vs-4698",
  "lunch-bag-chaton-vs-4705": "lunch-bag-dinosaure-vs-4698",
};

const nextConfig: NextConfig = {
  async redirects() {
    return [
      // Plus de pages de catégorie à part : tout est dans le catalogue, filtré par catégorie.
      { source: "/:locale(fr|ar|en)/c/:famille", destination: "/:locale/catalogue?famille=:famille", permanent: true },
      ...Object.entries(REUNIS).map(([from, to]) => ({ source: `/:locale(fr|ar|en)/p/${from}`, destination: `/:locale/p/${to}`, permanent: true })),
    ];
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

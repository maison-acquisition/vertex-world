// Aperçu des photos d'origine de la vitrine et de la boutique dans l'admin. En local, on les lit
// directement dans le dossier du site ; en ligne, on redirige vers lui.
import { readFile } from "node:fs/promises";
import path from "node:path";

const TYPES: Record<string, string> = { webp: "image/webp", jpg: "image/jpeg", png: "image/png", svg: "image/svg+xml", mp4: "video/mp4", webm: "video/webm" };

export async function GET(_: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const parts = (await params).path.filter((p) => p && p !== ".." && !p.includes("\\"));
  // « _b/… » = une photo d'origine du site de vente ; les photos produits vivent aussi dans la boutique.
  const site = parts[0] === "products" || parts[0] === "_b" ? "boutique" : "vitrine";
  if (parts[0] === "_b") parts.shift();
  const rel = parts.join("/");
  const prodUrl = site === "boutique" ? process.env.BOUTIQUE_URL : process.env.VITRINE_URL;
  if (prodUrl && process.env.NODE_ENV === "production") return Response.redirect(`${prodUrl}/media/${rel}`, 302);
  try {
    const file = await readFile(path.join(process.cwd(), "..", site, "public", "media", ...parts));
    return new Response(file, { headers: { "Content-Type": TYPES[rel.split(".").pop() ?? ""] ?? "application/octet-stream", "Cache-Control": "public, max-age=3600" } });
  } catch {
    return new Response("Introuvable", { status: 404 });
  }
}

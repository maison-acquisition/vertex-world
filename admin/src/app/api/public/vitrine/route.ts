// API publique lue par le site vitrine : tout le contenu modifiable, brut
// (le site choisit lui-même la langue avec la règle de repli sur le français).
import { q } from "@/lib/db";
import type { TText } from "@/lib/text";
import { applyDue } from "@/lib/publish";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const origin = process.env.ADMIN_PUBLIC_URL || new URL(req.url).origin;
  const abs = (u: string) => (u.startsWith("/uploads/") ? origin + u : u);
  await applyDue(); // les publications dont la minute d'attente est passée
  const [rows, settings] = await Promise.all([
    q<{ key: string; kind: string; value: TText }>("SELECT `key`, kind, value FROM content WHERE site = 'vitrine'"),
    // Seuls les réglages publics sortent (jamais les réglages internes).
    q<{ key: string; value: unknown }>("SELECT `key`, value FROM settings WHERE `key` IN ('coordonnees', 'reseaux')"),
  ]);
  const texts: Record<string, TText> = {};
  const media: Record<string, string> = {};
  for (const r of rows) {
    if (r.kind === "image" || r.kind === "video") {
      // Clé = chemin d'origine dans la vitrine (« /media/atelier.webp »).
      const src = (r.value as TText & { src?: string }).src;
      if (src) media[src] = abs(r.value.fr);
    } else texts[r.key] = r.value;
  }
  return Response.json(
    { texts, media, settings: Object.fromEntries(settings.map((s) => [s.key, s.value])) },
    { headers: { "Cache-Control": "no-store" } },
  );
}

// Fil d'actualités lu par la page « Actualités » de la vitrine.
import { publicPosts } from "@/lib/posts";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const origin = process.env.ADMIN_PUBLIC_URL || new URL(req.url).origin;
  const posts = (await publicPosts()).map((p) => ({
    id: p.id,
    pinned: p.pinned,
    date: p.publish_at,
    body: p.body,
    media: p.media.map((m) => ({ ...m, url: m.url.startsWith("/uploads/") ? origin + m.url : m.url })),
  }));
  return Response.json({ posts }, { headers: { "Cache-Control": "no-store" } });
}

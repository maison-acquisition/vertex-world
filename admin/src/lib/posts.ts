import "server-only";
import { q } from "./db";
import type { TText } from "./text";

export type Media = { url: string; type: "image" | "video"; width?: number; height?: number };
export type Post = {
  id: number;
  status: "brouillon" | "publie" | "masque";
  pinned: boolean;
  publish_at: string;
  body: TText;
  media: Media[];
  created_at: string;
  updated_at: string;
  author: string | null;
};

export async function listPosts() {
  return q<Post>(
    `SELECT p.*, u.name AS author FROM posts p LEFT JOIN users u ON u.id = p.created_by
     ORDER BY p.pinned DESC, p.publish_at DESC`,
  );
}

/** Ce que voit le site : publié, et dont l'heure de publication est passée. */
export async function publicPosts(limit = 60) {
  return q<Post>(
    `SELECT id, pinned, publish_at, body, media FROM posts
     WHERE status = 'publie' AND publish_at <= now(3)
     ORDER BY pinned DESC, publish_at DESC LIMIT $1`,
    [limit],
  );
}

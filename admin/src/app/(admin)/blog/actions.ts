"use server";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { one, q } from "@/lib/db";
import { isBlobUrl } from "@/lib/media";
import type { Media } from "@/lib/posts";
import { merge, type TText } from "@/lib/text";

type Draft = { fr: string; ar?: string; en?: string; media: Media[]; publishAt?: string | null; status: "brouillon" | "publie" };

function clean(d: Draft) {
  // Seuls les fichiers envoyés par l'admin (disque local ou stockage Blob) sont acceptés.
  const media = (d.media ?? []).filter((m) => typeof m.url === "string" && (m.url.startsWith("/uploads/") || isBlobUrl(m.url))).slice(0, 10);
  const when = d.publishAt ? new Date(d.publishAt) : new Date();
  if (Number.isNaN(when.getTime())) throw new Error("Date de publication invalide.");
  return { media, when: when.toISOString() };
}

export async function createPost(d: Draft) {
  const user = await requireUser("blog");
  if (!d.fr.trim() && !d.media?.length) return { error: "Écrivez un texte ou ajoutez une photo." };
  const { media, when } = clean(d);
  const body = merge(null, { fr: d.fr.trim(), ar: d.ar, en: d.en });
  const row = await one<{ id: number }>(
    "INSERT INTO posts (status, publish_at, body, media, created_by) VALUES ($1, $2, $3, $4, $5) RETURNING id",
    [d.status, when, body, JSON.stringify(media), user.id],
  );
  revalidatePath("/blog");
  return { id: row!.id };
}

export async function updatePost(id: number, d: Draft) {
  await requireUser("blog");
  const prev = await one<{ body: TText }>("SELECT body FROM posts WHERE id = $1", [id]);
  if (!prev) return { error: "Publication introuvable." };
  const { media, when } = clean(d);
  const body = merge(prev.body, { fr: d.fr.trim(), ar: d.ar ?? "", en: d.en ?? "" });
  await q("UPDATE posts SET body = $2, media = $3, publish_at = $4, status = $5, updated_at = now() WHERE id = $1", [
    id, body, JSON.stringify(media), when, d.status,
  ]);
  revalidatePath("/blog");
  return { id };
}

export async function setPostState(id: number, patch: { status?: "publie" | "masque" | "brouillon"; pinned?: boolean }) {
  await requireUser("blog");
  if (patch.status) await q("UPDATE posts SET status = $2, updated_at = now() WHERE id = $1", [id, patch.status]);
  if (patch.pinned !== undefined) await q("UPDATE posts SET pinned = $2, updated_at = now() WHERE id = $1", [id, patch.pinned]);
  revalidatePath("/blog");
}

export async function deletePost(id: number) {
  await requireUser("blog");
  await q("DELETE FROM posts WHERE id = $1", [id]);
  revalidatePath("/blog");
}

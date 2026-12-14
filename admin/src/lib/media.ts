import "server-only";
import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { del, put } from "@vercel/blob";
import sharp from "sharp";

/**
 * Stockage des photos et vidéos envoyées depuis l'admin.
 *
 * En local : fichiers dans `public/uploads`, servis par l'admin lui-même.
 * En ligne (Vercel, sans disque) : le stockage Vercel Blob `vertex-medias`
 * (public, région Paris), URL absolues *.public.blob.vercel-storage.com.
 * Les fichiers de plus de 4 Mo partent directement du navigateur vers Blob
 * (limite de 4,5 Mo par requête sur Vercel), puis `processUploaded()` les
 * retravaille comme les autres.
 * Le reste du code ne voit que `saveMedia()` et l'URL qu'il rend.
 */

const IMAGE = /^image\/(jpeg|png|webp|avif|heic|heif|gif)$/;
const VIDEO = /^video\/(mp4|webm|quicktime)$/;
export const MAX_IMAGE = 15 * 1024 * 1024;
export const MAX_VIDEO = 80 * 1024 * 1024;

import type { Saved } from "./media-types";
export type { Saved };

export async function saveMedia(file: File, folder: string): Promise<Saved> {
  const isImage = IMAGE.test(file.type);
  const isVideo = VIDEO.test(file.type);
  if (!isImage && !isVideo) throw new Error("Format non pris en charge (photo JPG/PNG/WebP/HEIC ou vidéo MP4/WebM/MOV).");
  if (isImage && file.size > MAX_IMAGE) throw new Error("Photo trop lourde (15 Mo maximum).");
  if (isVideo && file.size > MAX_VIDEO) throw new Error("Vidéo trop lourde (80 Mo maximum).");

  return store(Buffer.from(await file.arrayBuffer()), file.type, folder);
}

const useBlob = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN && process.env.VERCEL);

/** Écrit le fichier (photo retravaillée en WebP, vidéo telle quelle) sur le disque local ou dans Blob. */
async function store(buf: Buffer, type: string, folder: string): Promise<Saved> {
  const id = `${Date.now().toString(36)}-${randomBytes(4).toString("hex")}`;
  const write = async (name: string, data: Buffer, contentType: string) => {
    if (useBlob()) return (await put(`${folder}/${name}`, data, { access: "public", contentType, addRandomSuffix: false })).url;
    const dir = path.join(process.cwd(), "public", "uploads", folder);
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, name), data);
    return `/uploads/${folder}/${name}`;
  };
  if (IMAGE.test(type)) {
    // Une photo de téléphone pèse souvent 5 Mo : on la ramène à 2000 px en WebP,
    // tournée selon son EXIF, comme les photos déjà sur le site.
    const img = sharp(buf, { failOn: "none" }).rotate().resize({ width: 2000, height: 2000, fit: "inside", withoutEnlargement: true });
    const { data, info } = await img.webp({ quality: 82 }).toBuffer({ resolveWithObject: true });
    return { url: await write(`${id}.webp`, data, "image/webp"), type: "image", width: info.width, height: info.height };
  }
  const ext = type === "video/webm" ? "webm" : type === "video/quicktime" ? "mov" : "mp4";
  return { url: await write(`${id}.${ext}`, buf, type), type: "video" };
}

/** Un fichier envoyé directement du navigateur vers Blob (« originaux/… ») : on le range comme les autres. */
export const isBlobUrl = (u: string) => /^https:\/\/[a-z0-9]+\.public\.blob\.vercel-storage\.com\//i.test(u);

export async function processUploaded(url: string, folder: string): Promise<Saved> {
  if (!isBlobUrl(url) || !new URL(url).pathname.startsWith("/originaux/")) throw new Error("Fichier inconnu.");
  const res = await fetch(url);
  if (!res.ok) throw new Error("Fichier introuvable.");
  const type = res.headers.get("content-type") ?? "";
  if (!IMAGE.test(type) && !VIDEO.test(type)) throw new Error("Format non pris en charge.");
  if (VIDEO.test(type)) {
    // Une vidéo reste telle quelle : pas de recopie d'un fichier de 80 Mo.
    return { url, type: "video" };
  }
  const saved = await store(Buffer.from(await res.arrayBuffer()), type, folder);
  await del(url).catch(() => {});
  return saved;
}

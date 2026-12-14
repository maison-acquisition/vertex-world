"use client";
import { upload } from "@vercel/blob/client";
import type { Saved } from "./media-types";

/**
 * Envoie une photo ou une vidéo depuis l'admin. Jusqu'à 4 Mo (ou en local) :
 * par l'admin. Au-delà, en ligne : directement vers Vercel Blob, puis l'admin
 * la retravaille — Vercel refuse les requêtes de plus de 4,5 Mo.
 */
export async function uploadMedia(file: File, folder: string): Promise<Saved> {
  const local = ["localhost", "127.0.0.1"].includes(window.location.hostname);
  if (local || file.size <= 4 * 1024 * 1024) {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("folder", folder);
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    const data = await res.json().catch(() => ({ error: "Envoi impossible." }));
    if (!res.ok) throw new Error(data.error ?? "Envoi impossible.");
    return data;
  }
  const name = file.name.replace(/[^a-z0-9.]+/gi, "-").slice(-60) || "fichier";
  const blob = await upload(`originaux/${folder}/${name}`, file, {
    access: "public",
    handleUploadUrl: "/api/upload/blob",
    multipart: file.size > 20 * 1024 * 1024,
  }).catch((e: Error) => {
    throw new Error(/size|too large/i.test(e.message) ? "Fichier trop lourd (80 Mo maximum)." : /content type|type/i.test(e.message) ? "Format non pris en charge." : "Envoi impossible : " + e.message);
  });
  const res = await fetch("/api/upload/finish", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url: blob.url, folder }) });
  const data = await res.json().catch(() => ({ error: "Envoi impossible." }));
  if (!res.ok) throw new Error(data.error ?? "Envoi impossible.");
  return data;
}

// Jeton d'envoi direct navigateur → Vercel Blob, pour les fichiers de plus de 4 Mo
// (une requête vers Vercel est limitée à 4,5 Mo). Réservé aux comptes de l'admin.
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { MAX_VIDEO } from "@/lib/media";

export async function POST(req: Request) {
  const body = (await req.json()) as HandleUploadBody;
  try {
    const json = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async (pathname) => {
        const user = await currentUser();
        if (!user || user.role === "livreur") throw new Error("Non autorisé.");
        if (!pathname.startsWith("originaux/")) throw new Error("Chemin refusé.");
        return {
          allowedContentTypes: ["image/jpeg", "image/png", "image/webp", "image/avif", "image/heic", "image/heif", "image/gif", "video/mp4", "video/webm", "video/quicktime"],
          maximumSizeInBytes: MAX_VIDEO,
          addRandomSuffix: true,
        };
      },
    });
    return NextResponse.json(json);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}

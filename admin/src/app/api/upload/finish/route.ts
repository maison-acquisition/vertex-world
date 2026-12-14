// Après un envoi direct vers Blob : la photo est retravaillée (WebP 2000 px) et rangée.
import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { processUploaded } from "@/lib/media";

export async function POST(req: Request) {
  const user = await currentUser();
  if (!user || user.role === "livreur") return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  const b = (await req.json().catch(() => null)) as { url?: string; folder?: string } | null;
  const folder = String(b?.folder ?? "divers").replace(/[^a-z0-9-]/gi, "") || "divers";
  try {
    return NextResponse.json(await processUploaded(String(b?.url ?? ""), folder));
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}

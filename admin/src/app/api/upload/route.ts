import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { saveMedia } from "@/lib/media";

export async function POST(req: Request) {
  const user = await currentUser();
  if (!user || user.role === "livreur") return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  const form = await req.formData();
  const file = form.get("file");
  const folder = String(form.get("folder") ?? "divers").replace(/[^a-z0-9-]/gi, "") || "divers";
  if (!(file instanceof File)) return NextResponse.json({ error: "Aucun fichier." }, { status: 400 });
  try {
    return NextResponse.json(await saveMedia(file, folder));
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}

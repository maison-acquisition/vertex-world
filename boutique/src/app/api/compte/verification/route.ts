import { NextResponse, type NextRequest } from "next/server";

import { applySession, callAdmin } from "@/lib/admin-api";

/**
 * Vérification de l'e-mail : sans `code`, on demande un envoi ; avec `code`,
 * on confirme. Le téléphone attend un fournisseur de SMS couvrant l'Algérie.
 */
export async function POST(request: NextRequest) {
  const b = await request.json().catch(() => ({}));
  const code = String(b.code || "").trim();
  const res = await callAdmin(
    code ? "/compte/verification/confirmer" : "/compte/verification/envoyer",
    { method: "POST", body: code ? { code } : {} },
  );
  await applySession(res.sessionToken);
  return NextResponse.json(res.body, { status: res.status });
}

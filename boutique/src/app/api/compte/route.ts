import { NextResponse } from "next/server";

import { applySession, callAdmin } from "@/lib/admin-api";

/** L'état du compte : profil, commandes, vérification. */
export async function GET() {
  const res = await callAdmin("/compte");
  await applySession(res.sessionToken);
  return NextResponse.json(res.body, { status: res.status });
}

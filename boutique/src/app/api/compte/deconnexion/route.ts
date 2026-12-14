import { NextResponse } from "next/server";

import { applySession, callAdmin } from "@/lib/admin-api";

export async function POST() {
  const res = await callAdmin("/compte/deconnexion", { method: "POST" });
  // Quoi que réponde la plateforme, la session locale est effacée.
  await applySession(res.sessionToken === undefined ? null : res.sessionToken);
  return NextResponse.json(res.body ?? { ok: true }, { status: res.status });
}

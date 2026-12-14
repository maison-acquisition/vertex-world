import { NextResponse, type NextRequest } from "next/server";

import { applySession, callAdmin } from "@/lib/admin-api";

export async function POST(request: NextRequest) {
  const b = await request.json().catch(() => ({}));
  const res = await callAdmin("/compte/connexion", {
    method: "POST",
    body: { email: String(b.email || ""), password: String(b.password || "") },
  });
  await applySession(res.sessionToken);
  return NextResponse.json(res.body, { status: res.status });
}

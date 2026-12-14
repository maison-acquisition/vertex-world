import { NextResponse, type NextRequest } from "next/server";

import { applySession, callAdmin } from "@/lib/admin-api";

/** Création de compte : relayée à l'admin VERTEX, session re-posée sur ce domaine. */
export async function POST(request: NextRequest) {
  const b = await request.json().catch(() => ({}));
  const res = await callAdmin("/compte/inscription", {
    method: "POST",
    body: {
      email: String(b.email || ""),
      password: String(b.password || ""),
      name: String(b.name || ""),
      phone: String(b.phone || ""),
      opt_in: Boolean(b.opt_in),
    },
  });
  await applySession(res.sessionToken);
  return NextResponse.json(res.body, { status: res.status });
}

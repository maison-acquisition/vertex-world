import { NextResponse, type NextRequest } from "next/server";

import { callAdmin } from "@/lib/admin-api";

/** Estimation des frais de livraison (réglés dans l'admin VERTEX). */
export async function GET(request: NextRequest) {
  const p = request.nextUrl.searchParams;
  const query = new URLSearchParams({
    total: String(Math.max(0, Number(p.get("total")) || 0)),
    wilaya: String(p.get("wilaya") || ""),
    mode: p.get("mode") === "stopdesk" ? "stopdesk" : "domicile",
  });
  const res = await callAdmin(`/livraison?${query}`);
  return NextResponse.json(res.body, { status: res.status });
}

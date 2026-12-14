import { NextResponse, type NextRequest } from "next/server";

import { callAdmin } from "@/lib/admin-api";

/** Vérifie un code promo (créé dans l'admin VERTEX › Promotions) et renvoie la remise. */
export async function GET(request: NextRequest) {
  const p = request.nextUrl.searchParams;
  const query = new URLSearchParams({
    code: String(p.get("code") || "").slice(0, 40),
    total: String(Math.max(0, Number(p.get("total")) || 0)),
  });
  const res = await callAdmin(`/promo?${query}`);
  return NextResponse.json(res.body, { status: res.status });
}

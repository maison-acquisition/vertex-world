import { NextResponse, type NextRequest } from "next/server";

/**
 * Relais des formulaires vers l'admin VERTEX (module Messages). Sans admin
 * joignable, on répond 503 : le formulaire ouvre alors la messagerie du
 * visiteur, aucun message n'est perdu.
 */
export async function POST(request: NextRequest) {
  const base = process.env.ADMIN_URL?.replace(/\/$/, "");
  if (!base) return NextResponse.json({ error: "Admin non relié." }, { status: 503 });
  const body = await request.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Message illisible." }, { status: 400 });
  try {
    const res = await fetch(`${base}/api/public/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...body, site: "boutique" }),
      cache: "no-store",
    });
    return NextResponse.json(await res.json().catch(() => ({})), { status: res.status });
  } catch {
    return NextResponse.json({ error: "Admin injoignable." }, { status: 503 });
  }
}

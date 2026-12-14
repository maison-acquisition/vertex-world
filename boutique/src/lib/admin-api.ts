import { cookies } from "next/headers";

/**
 * Le pont serveur vers l'admin VERTEX (comptes clients et commandes).
 * Remplace Verticaal, retiré du projet le 11/12/2026 — même contrat.
 *
 * Le navigateur ne parle jamais directement à l'admin : tout passe par les
 * routes /api/* de ce site, qui relaient vers `{ADMIN_URL}/api/public/boutique/…`.
 * Deux raisons :
 * — pas de CORS à ouvrir côté admin pour le navigateur ;
 * — le cookie de session client est re-émis sur NOTRE domaine, en HttpOnly,
 *   et re-transmis à chaque appel. Le client final ne voit qu'un seul site.
 */

const BASE = process.env.ADMIN_URL?.replace(/\/$/, "");

/** Le nom du cookie de session client posé par l'admin — répliqué chez nous. */
export function sessionCookieName(): string {
  return "vx_client";
}

export function adminConfigured(): boolean {
  return Boolean(BASE);
}

export type AdminResponse = {
  status: number;
  body: unknown;
  /** Jeton de session extrait du Set-Cookie de l'admin, s'il y en a un. */
  sessionToken: string | null | undefined;
};

/**
 * Appelle l'admin en re-jouant la session du visiteur.
 * `sessionToken === null` signifie « l'admin a fermé la session »
 * (déconnexion) ; `undefined`, « rien n'a changé ».
 */
export async function callAdmin(
  path: string,
  { method = "GET", body }: { method?: string; body?: unknown } = {},
): Promise<AdminResponse> {
  if (!BASE) {
    return { status: 503, body: { error: "La boutique n'est pas reliée à l'admin." }, sessionToken: undefined };
  }

  const jar = await cookies();
  const name = sessionCookieName();
  const token = jar.get(name)?.value;

  const res = await fetch(`${BASE}/api/public/boutique${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Cookie: `${name}=${encodeURIComponent(token)}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });

  // L'admin pose (ou efface) son cookie de session : on capture le jeton
  // pour le re-poser sur notre domaine.
  let sessionToken: string | null | undefined;
  for (const raw of res.headers.getSetCookie?.() ?? []) {
    if (!raw.startsWith(`${name}=`)) continue;
    const value = raw.slice(name.length + 1).split(";")[0];
    sessionToken = value ? decodeURIComponent(value) : null;
  }

  let parsed: unknown = null;
  try {
    parsed = await res.json();
  } catch {
    /* réponse vide ou non JSON */
  }
  return { status: res.status, body: parsed, sessionToken };
}

/** Pose ou efface le cookie de session sur la réponse de NOTRE domaine. */
export async function applySession(sessionToken: string | null | undefined): Promise<void> {
  if (sessionToken === undefined) return;
  const jar = await cookies();
  const name = sessionCookieName();
  if (sessionToken === null) {
    jar.delete(name);
    return;
  }
  jar.set(name, sessionToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    // Même durée que la session côté admin (30 jours).
    maxAge: 30 * 24 * 3600,
  });
}

/**
 * API ouverte aux autres plateformes (prestataire de livraison, ERP, compta…).
 * Accès par clé créée dans Paramètres > Connexions : « Authorization: Bearer vx_… ».
 * Une clé « lecture » lit ; une clé « lecture + écriture » peut aussi changer
 * le stock et le statut des commandes. Le détail est servi par GET /api/v1.
 */
import { checkApiKey } from "@/lib/apikeys";
import { inList, one, q } from "@/lib/db";
import { withItems } from "@/lib/order-queries";
import { ORDER_STATUS, setOrderStatus, type OrderStatus } from "@/lib/orders";
import { emit } from "@/lib/webhooks";

export const dynamic = "force-dynamic";

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

const ORDER_SQL = `SELECT o.id, o.number AS numero, o.status AS statut, o.created_at AS cree_le, o.updated_at AS modifie_le,
  o.name AS nom, o.phone AS telephone, o.email, o.wilaya, o.commune, o.delivery AS mode, o.address AS adresse, o.note,
  o.distance_km, o.subtotal_dzd AS sous_total_dzd, o.discount_dzd AS remise_dzd, o.shipping_dzd AS livraison_dzd,
  o.total_dzd, o.promo_code AS code_promo
  FROM orders o`;

/** Ajoute les articles de chaque commande (remplace json_agg de PostgreSQL), sans exposer l'id interne. */
async function withArticles(rows: Record<string, unknown>[]) {
  const full = await withItems(rows as { id: number }[], "i.sku, i.label AS libelle, i.qty AS quantite, i.unit_dzd AS prix_unitaire_dzd", "articles");
  return full.map(({ id: _id, ...o }) => o);
}
const oneOrder = async (where: string, params: unknown[]) => {
  const r = await q(`${ORDER_SQL} WHERE ${where}`, params);
  return r.length ? (await withArticles(r))[0] : null;
};

const API_DOC = {
  api: "VERTEX — API v1",
  authentification: "En-tête Authorization: Bearer <clé> (clé créée dans l'admin, Paramètres > Connexions)",
  routes: {
    "GET /api/v1/commandes": "Liste. Filtres : ?statut=nouvelle|confirmee|expediee|livree|annulee, ?depuis=2026-12-01T00:00:00Z (modifiées depuis), ?limite=100",
    "GET /api/v1/commandes/{numero}": "Une commande",
    "PATCH /api/v1/commandes/{numero}": "(écriture) Corps {\"statut\": \"expediee\"} — une annulation rend le stock",
    "GET /api/v1/produits": "Produits, déclinaisons, prix et stock",
    "GET /api/v1/stock": "Stock par SKU",
    "PATCH /api/v1/stock": "(écriture) Corps {\"sku\": \"VS-4757-1\", \"stock\": 12} ou {\"sku\": \"…\", \"rupture\": true} ; ou un tableau de ces objets",
    "GET /api/v1/clients": "Comptes clients (?depuis=…)",
  },
  statuts: ORDER_STATUS,
  webhooks:
    "Évènements envoyés en POST JSON aux adresses enregistrées : commande.creee, commande.statut, stock.modifie. Signature : X-Vertex-Signature = HMAC-SHA256(corps, secret).",
};

async function handle(req: Request, params: Promise<{ path?: string[] }>) {
  const key = await checkApiKey(req);
  if (!key) return json({ erreur: "Clé API absente, invalide ou révoquée." }, 401);
  const [res, id] = (await params).path ?? [];
  const url = new URL(req.url);
  const write = req.method !== "GET";
  if (write && !key.can_write) return json({ erreur: "Cette clé est en lecture seule." }, 403);
  const body = write ? await req.json().catch(() => null) : null;

  if (!res) return json(API_DOC);

  if (res === "commandes" && req.method === "GET") {
    if (id) {
      const o = await oneOrder("o.number = $1", [id]);
      return o ? json(o) : json({ erreur: "Commande introuvable." }, 404);
    }
    const where: string[] = [];
    const p: unknown[] = [];
    const statut = url.searchParams.get("statut");
    if (statut) {
      p.push(statut);
      where.push(`o.status = $${p.length}`);
    }
    const depuis = url.searchParams.get("depuis");
    if (depuis) {
      if (Number.isNaN(Date.parse(depuis))) return json({ erreur: "Date « depuis » illisible." }, 400);
      p.push(depuis);
      where.push(`o.updated_at >= $${p.length}`);
    }
    p.push(Math.min(500, Math.max(1, Number(url.searchParams.get("limite")) || 100)));
    return json({
      commandes: await withArticles(await q(`${ORDER_SQL} ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY o.created_at DESC LIMIT $${p.length}`, p)),
    });
  }

  if (res === "commandes" && req.method === "PATCH" && id) {
    const statut = String(body?.statut ?? "") as OrderStatus;
    if (!(statut in ORDER_STATUS)) return json({ erreur: `Statut attendu : ${Object.keys(ORDER_STATUS).join(", ")}.` }, 400);
    const o = await one<{ id: number }>("SELECT id FROM orders WHERE number = $1", [id]);
    if (!o) return json({ erreur: "Commande introuvable." }, 404);
    await setOrderStatus(o.id, statut);
    return json(await oneOrder("o.id = $1", [o.id]));
  }

  if (res === "produits" && req.method === "GET") {
    const produits = await q<{ id: number }>(
      "SELECT p.id, p.ref, p.slug, p.category AS categorie, p.name AS nom, p.hidden AS masque FROM products p ORDER BY p.position, p.id",
    );
    const ids = produits.map((p) => p.id);
    const vs = ids.length
      ? await q<{ product_id: number }>(
          `SELECT v.product_id, v.sku, v.motif, v.price_dzd AS prix_dzd, v.stock, v.out_of_stock AS rupture
           FROM variants v WHERE v.product_id IN ${inList(ids.length)} ORDER BY v.position`,
          ids,
        )
      : [];
    return json({
      // Comme json_agg : null pour un produit sans variante.
      produits: produits.map(({ id, ...p }) => {
        const list = vs.filter((v) => v.product_id === id).map(({ product_id: _p, ...v }) => v);
        return { ...p, variantes: list.length ? list : null };
      }),
    });
  }

  if (res === "stock" && req.method === "GET") {
    return json({
      stock: await q("SELECT v.sku, p.ref, v.stock, v.out_of_stock AS rupture FROM variants v JOIN products p ON p.id = v.product_id ORDER BY v.sku"),
    });
  }

  if (res === "stock" && req.method === "PATCH") {
    const items = (Array.isArray(body) ? body : [body]) as { sku?: string; stock?: number | null; rupture?: boolean }[];
    const done: unknown[] = [];
    for (const it of items) {
      if (!it?.sku) return json({ erreur: "Chaque ligne doit porter un « sku ».", deja_modifies: done }, 400);
      const stock = it.stock === undefined ? undefined : it.stock === null ? null : Math.max(0, Math.round(Number(it.stock)));
      if (typeof stock === "number" && Number.isNaN(stock)) return json({ erreur: `Stock illisible pour ${it.sku}.`, deja_modifies: done }, 400);
      await q(
        `UPDATE variants SET stock = CASE WHEN $2 THEN $3 ELSE stock END,
                             out_of_stock = coalesce($4, out_of_stock)
         WHERE upper(sku) = upper($1)`,
        [it.sku, stock !== undefined, stock ?? null, typeof it.rupture === "boolean" ? it.rupture : null],
      );
      const r = await one("SELECT sku, stock, out_of_stock AS rupture FROM variants WHERE upper(sku) = upper($1)", [it.sku]);
      if (!r) return json({ erreur: `SKU inconnu : ${it.sku}.`, deja_modifies: done }, 404);
      done.push(r);
    }
    await emit("stock.modifie", { source: `api:${key.name}`, variantes: done });
    return json({ modifies: done });
  }

  if (res === "clients" && req.method === "GET") {
    const depuis = url.searchParams.get("depuis");
    if (depuis && Number.isNaN(Date.parse(depuis))) return json({ erreur: "Date « depuis » illisible." }, 400);
    return json({
      clients: await q(
        `SELECT c.id, c.name AS nom, c.email, c.phone AS telephone, c.verified AS verifie, c.created_at AS cree_le,
           (SELECT count(*) FROM orders o WHERE o.customer_id = c.id) AS commandes
         FROM customers c ${depuis ? "WHERE c.created_at >= $1" : ""} ORDER BY c.created_at DESC LIMIT 1000`,
        depuis ? [depuis] : [],
      ),
    });
  }

  return json({ erreur: "Route inconnue. GET /api/v1 donne la liste." }, 404);
}

type Ctx = { params: Promise<{ path?: string[] }> };
export const GET = (req: Request, { params }: Ctx) => handle(req, params);
export const PATCH = (req: Request, { params }: Ctx) => handle(req, params);

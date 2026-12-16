import "server-only";
import { tx, type Conn } from "./db";
import { computeShipping, shippingConfig } from "./shipping";
import { emit } from "./webhooks";

export const ORDER_STATUS = {
  nouvelle: "À confirmer",
  confirmee: "Confirmée",
  expediee: "En livraison",
  livree: "Livrée",
  annulee: "Annulée",
} as const;
export type OrderStatus = keyof typeof ORDER_STATUS;

export type Line = { ref: string; sku: string; qty: number };
export type OrderInput = {
  lines: Line[];
  customerId: number | null;
  name: string;
  phone: string;
  email: string | null;
  wilaya: string;
  commune: string;
  delivery: "domicile" | "stopdesk";
  address: string;
  note: string;
  promo?: string;
};

/** « 261211-004 » : la date et le rang du jour, lisible au téléphone. */
async function nextNumber(c: Conn) {
  const d = new Date();
  const day = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  const r = await c.query<{ n: number }>("SELECT count(*) AS n FROM orders WHERE number LIKE $1", [`${day}-%`]);
  return `${day}-${String(r.rows[0].n + 1).padStart(3, "0")}`;
}

/**
 * Crée une commande à partir des seules références : le prix vient de la base,
 * jamais du navigateur. Le stock suivi est réservé tout de suite (paiement à la
 * livraison : sinon on survend), et rendu si la commande est annulée.
 */
export async function createOrder(input: OrderInput) {
  try {
    const r = await placeOrder(input);
    // Après validation seulement : les plateformes connectées sont prévenues.
    await emit("commande.creee", {
      numero: r.number, total_dzd: r.total, livraison_dzd: r.shipping, client: { nom: input.name, telephone: input.phone, email: input.email },
      wilaya: input.wilaya, commune: input.commune, mode: input.delivery, adresse: input.address, note: input.note,
      articles: r.items.map((i) => ({ sku: i.sku, libelle: i.label, quantite: i.qty, prix_unitaire_dzd: i.unit })),
    });
    return r;
  } catch (e) {
    // Une ligne refusée annule TOUTE la commande (stock déjà réservé compris).
    if (e instanceof OrderError) return { ok: false as const, error: e.message };
    throw e;
  }
}

export class OrderError extends Error {}

async function placeOrder(input: OrderInput) {
  return tx(async (c) => {
    const items: { product_id: number; variant_id: number; label: string; sku: string; qty: number; unit: number }[] = [];
    for (const l of input.lines) {
      const qty = Math.max(0, Math.min(50, Math.round(Number(l.qty) || 0)));
      if (!qty) continue;
      const r = await c.query<{ pid: number; vid: number; name: string; motif: string; price: number; stock: number | null; out: boolean; sku: string; variants: number }>(
        `SELECT p.id AS pid, v.id AS vid, JSON_UNQUOTE(JSON_EXTRACT(p.name, '$.fr')) AS name,
                JSON_UNQUOTE(JSON_EXTRACT(v.motif, '$.fr')) AS motif, v.price_dzd AS price,
                v.stock, v.out_of_stock AS \`out\`, v.sku,
                (SELECT count(*) FROM variants x WHERE x.product_id = p.id) AS variants
         FROM products p JOIN variants v ON v.product_id = p.id
         WHERE lower(p.ref) = lower($1) AND upper(v.sku) = upper($2) AND NOT p.hidden
         FOR UPDATE`,
        [l.ref, l.sku],
      );
      const v = r.rows[0];
      if (!v) throw new OrderError("Un produit du panier n'est plus disponible.");
      if (v.out || v.stock === 0) throw new OrderError(`« ${v.name} » est en rupture de stock.`);
      if (v.stock !== null && v.stock < qty)
        throw new OrderError(`Il ne reste que ${v.stock} « ${v.name} » en stock.`);
      if (v.stock !== null) await c.query("UPDATE variants SET stock = stock - $2 WHERE id = $1", [v.vid, qty]);
      const label = v.variants > 1 && v.motif && v.motif !== v.name ? `${v.name} — ${v.motif}` : v.name;
      items.push({ product_id: v.pid, variant_id: v.vid, label, sku: v.sku, qty, unit: v.price });
    }
    if (!items.length) throw new OrderError("Panier vide.");

    const subtotal = items.reduce((s, i) => s + i.unit * i.qty, 0);
    let discount = 0;
    let promoCode: string | null = null;
    if (input.promo?.trim()) {
      const p = (
        await c.query<{ id: number; code: string; kind: string; amount: number }>(
          `SELECT id, code, kind, amount FROM promos WHERE upper(code) = upper($1) AND active
           AND (starts_at IS NULL OR starts_at <= now(3)) AND (ends_at IS NULL OR ends_at > now(3))`,
          [input.promo.trim()],
        )
      ).rows[0];
      if (!p) throw new OrderError("Code promo inconnu ou expiré.");
      discount = Math.min(subtotal, p.kind === "pourcent" ? Math.round((subtotal * p.amount) / 100) : p.amount);
      promoCode = p.code;
      await c.query("UPDATE promos SET uses = uses + 1 WHERE id = $1", [p.id]);
    }
    // Frais de livraison : réglés dans Livraisons (0 DA par défaut).
    const ship = computeShipping(await shippingConfig(), subtotal - discount, input.wilaya, input.delivery);
    const shipping = ship.price;
    const number = await nextNumber(c);
    const o = {
      id: (
        await c.query(
        `INSERT INTO orders (number, customer_id, name, phone, email, wilaya, commune, delivery, address, note,
                             subtotal_dzd, discount_dzd, shipping_dzd, total_dzd, promo_code, distance_km)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)`,
        [number, input.customerId, input.name, input.phone, input.email, input.wilaya, input.commune, input.delivery,
         input.address, input.note || null, subtotal, discount, shipping, subtotal - discount + shipping, promoCode, ship.km],
        )
      ).insertId,
    };
    for (const i of items)
      await c.query(
        "INSERT INTO order_items (order_id, product_id, variant_id, label, sku, qty, unit_dzd) VALUES ($1,$2,$3,$4,$5,$6,$7)",
        [o.id, i.product_id, i.variant_id, i.label, i.sku, i.qty, i.unit],
      );
    return { ok: true as const, id: o.id, number, subtotal, discount, shipping, total: subtotal - discount + shipping, items };
  });
}

/** Change le statut ; une annulation rend le stock réservé. */
export async function setOrderStatus(id: number, status: OrderStatus, courierId?: number | null) {
  const changed = await applyStatus(id, status, courierId);
  if (changed) await emit("commande.statut", changed);
}

async function applyStatus(id: number, status: OrderStatus, courierId?: number | null) {
  return tx(async (c) => {
    const o = (await c.query<{ status: OrderStatus; number: string }>("SELECT status, number FROM orders WHERE id = $1 FOR UPDATE", [id])).rows[0];
    if (!o) throw new Error("Commande introuvable.");
    if (o.status === status) return null;
    if (status === "annulee" && o.status !== "annulee")
      await c.query(
        `UPDATE variants v JOIN order_items i ON i.variant_id = v.id SET v.stock = v.stock + i.qty
         WHERE i.order_id = $1 AND v.stock IS NOT NULL`,
        [id],
      );
    if (o.status === "annulee" && status !== "annulee") {
      // Rétablir une commande reprend le stock : on refuse s'il n'y en a plus assez.
      const manque = (
        await c.query<{ label: string }>(
          `SELECT i.label FROM order_items i JOIN variants v ON v.id = i.variant_id
           WHERE i.order_id = $1 AND v.stock IS NOT NULL AND v.stock < i.qty`,
          [id],
        )
      ).rows;
      if (manque.length) throw new OrderError(`Stock insuffisant pour rétablir : ${manque.map((m) => m.label).join(", ")}.`);
      await c.query(
        `UPDATE variants v JOIN order_items i ON i.variant_id = v.id SET v.stock = greatest(0, v.stock - i.qty)
         WHERE i.order_id = $1 AND v.stock IS NOT NULL`,
        [id],
      );
    }
    // Le compteur d'utilisations d'un code promo suit les commandes non annulées.
    if (status === "annulee" || o.status === "annulee")
      await c.query("UPDATE promos JOIN orders o ON upper(promos.code) = upper(o.promo_code) SET promos.uses = greatest(0, promos.uses + $2) WHERE o.id = $1", [id, status === "annulee" ? -1 : 1]);
    await c.query(
      "UPDATE orders SET status = $2, courier_id = coalesce($3, courier_id), updated_at = now(3) WHERE id = $1",
      [id, status, courierId ?? null],
    );
    return { numero: o.number, ancien_statut: o.status, statut: status };
  });
}

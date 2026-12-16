import "server-only";
import { inList, q } from "./db";
import type { OrderStatus } from "./orders";

export type OrderRow = {
  id: number; number: string; name: string; phone: string; email: string | null; wilaya: string; commune: string;
  delivery: "domicile" | "stopdesk"; address: string | null; note: string | null; status: OrderStatus;
  subtotal_dzd: number; discount_dzd: number; shipping_dzd: number; total_dzd: number; promo_code: string | null;
  courier_id: number | null; courier: string | null; customer_id: number | null; created_at: string; updated_at: string;
  items: { label: string; sku: string; qty: number; unit_dzd: number }[];
};

const SELECT = `SELECT o.*, u.name AS courier FROM orders o LEFT JOIN users u ON u.id = o.courier_id`;

/** Les articles de ces commandes, rangés sous chacune (remplace json_agg de PostgreSQL). */
export async function withItems<O extends { id: number }, K extends string = "items">(
  orders: O[],
  cols = "i.label, i.sku, i.qty, i.unit_dzd",
  key = "items" as K,
): Promise<(O & Record<K, Record<string, unknown>[] | null>)[]> {
  const ids = orders.map((o) => o.id);
  const rows = ids.length
    ? await q<Record<string, unknown> & { order_id: number }>(
        `SELECT i.order_id, ${cols} FROM order_items i WHERE i.order_id IN ${inList(ids.length)} ORDER BY i.id`,
        ids,
      )
    : [];
  const by = new Map<number, Record<string, unknown>[]>();
  for (const { order_id, ...it } of rows) {
    const list = by.get(order_id) ?? [];
    list.push(it);
    by.set(order_id, list);
  }
  // Comme json_agg : null quand la commande n'a aucun article.
  return orders.map((o) => ({ ...o, [key]: by.get(o.id) ?? null }) as O & Record<K, Record<string, unknown>[] | null>);
}

export const listOrders = async (where = "TRUE", params: unknown[] = []) =>
  (await withItems(await q<Omit<OrderRow, "items">>(`${SELECT} WHERE ${where} ORDER BY o.created_at DESC LIMIT 500`, params))) as unknown as OrderRow[];
export const getOrder = async (id: number) => (await listOrders("o.id = $1", [id]))[0] ?? null;
export const couriers = () => q<{ id: number; name: string }>("SELECT id, name FROM users WHERE role = 'livreur' AND active ORDER BY name");

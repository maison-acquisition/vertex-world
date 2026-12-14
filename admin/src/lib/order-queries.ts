import "server-only";
import { one, q } from "./db";
import type { OrderStatus } from "./orders";

export type OrderRow = {
  id: number; number: string; name: string; phone: string; email: string | null; wilaya: string; commune: string;
  delivery: "domicile" | "stopdesk"; address: string | null; note: string | null; status: OrderStatus;
  subtotal_dzd: number; discount_dzd: number; shipping_dzd: number; total_dzd: number; promo_code: string | null;
  courier_id: number | null; courier: string | null; customer_id: number | null; created_at: string; updated_at: string;
  items: { label: string; sku: string; qty: number; unit_dzd: number }[];
};

const SELECT = `SELECT o.*, u.name AS courier,
  (SELECT json_agg(json_build_object('label', i.label, 'sku', i.sku, 'qty', i.qty, 'unit_dzd', i.unit_dzd) ORDER BY i.id)
   FROM order_items i WHERE i.order_id = o.id) AS items
  FROM orders o LEFT JOIN users u ON u.id = o.courier_id`;

export const listOrders = (where = "TRUE", params: unknown[] = []) =>
  q<OrderRow>(`${SELECT} WHERE ${where} ORDER BY o.created_at DESC LIMIT 500`, params);
export const getOrder = (id: number) => one<OrderRow>(`${SELECT} WHERE o.id = $1`, [id]);
export const couriers = () => q<{ id: number; name: string }>("SELECT id, name FROM users WHERE role = 'livreur' AND active ORDER BY name");

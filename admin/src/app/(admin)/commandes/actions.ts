"use server";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { one } from "@/lib/db";
import { OrderError, setOrderStatus, type OrderStatus } from "@/lib/orders";

/** Le gérant fait avancer une commande ; le livreur ne peut que marquer « livrée » une commande qui lui est confiée. */
export async function moveOrder(id: number, status: OrderStatus, courierId?: number | null) {
  const user = await requireUser();
  if (user.role === "redacteur") return { error: "Non autorisé." };
  if (user.role === "livreur") {
    const o = await one<{ courier_id: number | null; status: string }>("SELECT courier_id, status FROM orders WHERE id = $1", [id]);
    if (!o || o.courier_id !== user.id || o.status !== "expediee" || status !== "livree") return { error: "Non autorisé." };
  }
  if (status === "expediee" && user.role === "gerant" && !courierId) {
    const c = await one<{ id: number }>("SELECT id FROM users WHERE role = 'livreur' AND active ORDER BY id LIMIT 1");
    courierId = c?.id ?? null;
  }
  try {
    await setOrderStatus(id, status, courierId);
  } catch (e) {
    // Les refus métier (stock insuffisant…) s'affichent tels quels ; le reste reste générique.
    return { error: e instanceof OrderError ? e.message : "L'opération n'a pas abouti. Réessayez." };
  }
  revalidatePath("/commandes");
  revalidatePath("/livraisons");
  revalidatePath("/");
}

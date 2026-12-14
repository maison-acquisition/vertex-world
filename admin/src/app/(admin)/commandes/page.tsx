import { requireUser } from "@/lib/auth";
import { listOrders } from "@/lib/order-queries";
import { OrderList } from "./OrderViews";

export const metadata = { title: "Commandes" };

export default async function Page() {
  await requireUser("commandes");
  const orders = await listOrders();
  return (
    <>
      <div className="entete">
        <div>
          <h1>Commandes</h1>
          <p className="sous">Paiement à la livraison : appelez le client pour confirmer, puis remettez le colis au livreur.</p>
        </div>
      </div>
      <OrderList orders={orders} />
    </>
  );
}

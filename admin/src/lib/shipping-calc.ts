/**
 * Frais de livraison, réglés par VERTEX dans Paramètres > Livraison.
 *
 * Tarif de base = forfait (domicile ou point de retrait) + prix au km × km de
 * la wilaya (distance depuis le dépôt, saisie une fois par wilaya).
 * Puis les règles : « à partir de X DA de commande, jusqu'à Y km (ou sans
 * limite) → livraison à Z DA » (Z = 0 : gratuite). Quand plusieurs règles
 * s'appliquent, la moins chère gagne ; une règle ne peut pas coûter plus que
 * le tarif de base.
 */
export type ShippingRule = { min_order: number; max_km: number | null; price: number };
export type ShippingConfig = {
  base_domicile: number;
  base_stopdesk: number;
  per_km: number;
  km: Record<string, number>;
  rules: ShippingRule[];
};

export const DEFAULT_SHIPPING: ShippingConfig = { base_domicile: 0, base_stopdesk: 0, per_km: 0, km: {}, rules: [] };

/** « 16 - Alger » → « 16 ». */
export const wilayaCode = (w: string) => (w.match(/^\s*(\d{1,2})/)?.[1] ?? "").padStart(2, "0");

export function computeShipping(cfg: ShippingConfig, subtotal: number, wilaya: string, delivery: "domicile" | "stopdesk") {
  const km = cfg.km[wilayaCode(wilaya)] ?? null;
  const base = Math.max(0, Math.round((delivery === "stopdesk" ? cfg.base_stopdesk : cfg.base_domicile) + cfg.per_km * (km ?? 0)));
  let price = base;
  let rule: ShippingRule | null = null;
  for (const r of cfg.rules) {
    if (subtotal < r.min_order) continue;
    // Une limite de km ne s'applique que si la distance de la wilaya est connue.
    if (r.max_km !== null && (km === null || km > r.max_km)) continue;
    if (r.price < price) {
      price = r.price;
      rule = r;
    }
  }
  return { price: Math.max(0, price), base, km, rule };
}

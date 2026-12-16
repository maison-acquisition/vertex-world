import "server-only";
import { one } from "./db";
import { DEFAULT_SHIPPING, type ShippingConfig } from "./shipping-calc";

export * from "./shipping-calc";

export async function shippingConfig(): Promise<ShippingConfig> {
  const r = await one<{ value: Partial<ShippingConfig> }>("SELECT value FROM settings WHERE `key` = 'livraison'");
  return { ...DEFAULT_SHIPPING, ...(r?.value ?? {}) };
}

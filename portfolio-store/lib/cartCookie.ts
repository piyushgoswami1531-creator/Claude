/**
 * The cart lives in one cookie: "variantId.quantity~variantId.quantity".
 * It holds no names or prices; those are always looked up again.
 */
export const CART_COOKIE = "cart";
export const CART_COOKIE_DAYS = 30;
export const MAX_LINES = 20; // place_order() in the database has the same limits
export const MAX_QUANTITY = 10;

export type CartEntry = { variantId: string; quantity: number };

export function parseCart(value: string | undefined): CartEntry[] {
  const seen = new Map<string, number>();
  for (const part of (value ?? "").split("~")) {
    const m = /^([A-Za-z0-9-]{1,80})\.(\d{1,2})$/.exec(part);
    const quantity = m ? Number(m[2]) : 0;
    if (m && quantity >= 1 && quantity <= MAX_QUANTITY && seen.size < MAX_LINES) seen.set(m[1], quantity);
  }
  return [...seen].map(([variantId, quantity]) => ({ variantId, quantity }));
}

export const serializeCart = (entries: CartEntry[]) => entries.map((e) => `${e.variantId}.${e.quantity}`).join("~");

export const cartCount = (entries: CartEntry[]) => entries.reduce((n, e) => n + e.quantity, 0);

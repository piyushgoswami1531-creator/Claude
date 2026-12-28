import "server-only";
import { cookies } from "next/headers";
import { CART_COOKIE, CART_COOKIE_DAYS, parseCart, serializeCart, type CartEntry } from "@/lib/cartCookie";
import { variantPrice } from "@/lib/catalog";
import { getProducts } from "@/lib/queries";
import { siteConfig } from "@/lib/siteConfig";
import type { ProductImage } from "@/lib/types";

export type CartLine = {
  variantId: string;
  name: string;
  slug: string;
  options: string; // "50 ml, Navy"
  image: ProductImage | null;
  unitPaise: number;
  quantity: number;
  /** Most the customer can have right now. */
  available: number;
};

export type Cart = { lines: CartLine[]; subtotalPaise: number; shippingPaise: number; totalPaise: number; canCheckout: boolean };

export const toPaise = (rupees: number) => Math.round(rupees * 100);
export const SHIPPING_PAISE = toPaise(siteConfig.shipping.fee);
export const FREE_SHIPPING_FROM_PAISE = toPaise(siteConfig.shipping.freeFrom);

export const readCart = async () => parseCart((await cookies()).get(CART_COOKIE)?.value);

/** Only works inside a server action. */
export async function writeCart(entries: CartEntry[]) {
  const jar = await cookies();
  if (entries.length === 0) {
    jar.delete(CART_COOKIE);
    return;
  }
  jar.set(CART_COOKIE, serializeCart(entries), {
    // Readable by the page, so the header can show the count on cached pages.
    httpOnly: false,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: CART_COOKIE_DAYS * 24 * 60 * 60,
  });
}

/** The cart with today's names, prices and stock. Products that no longer exist drop out. */
export async function getCart(): Promise<Cart> {
  const { products } = await getProducts();
  const byVariant = new Map(products.flatMap((p) => p.variants.map((v) => [v.id, { p, v }] as const)));

  const lines = (await readCart()).flatMap(({ variantId, quantity }): CartLine[] => {
    const found = byVariant.get(variantId);
    if (!found) return [];
    const { p, v } = found;
    return [{
      variantId,
      name: p.name,
      slug: p.slug,
      options: [v.size, v.colour].filter(Boolean).join(", "),
      image: p.images[0] ?? null,
      unitPaise: toPaise(variantPrice(p, v)),
      quantity,
      available: p.in_stock ? v.stock : 0,
    }];
  });

  const subtotalPaise = lines.reduce((sum, l) => sum + l.unitPaise * l.quantity, 0);
  const shippingPaise = subtotalPaise === 0 || subtotalPaise >= FREE_SHIPPING_FROM_PAISE ? 0 : SHIPPING_PAISE;
  return {
    lines,
    subtotalPaise,
    shippingPaise,
    totalPaise: subtotalPaise + shippingPaise,
    canCheckout: lines.length > 0 && lines.every((l) => l.quantity <= l.available),
  };
}

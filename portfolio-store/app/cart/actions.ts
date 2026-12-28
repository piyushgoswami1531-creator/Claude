"use server";

import { readCart, writeCart } from "@/lib/cart";
import { MAX_LINES, MAX_QUANTITY } from "@/lib/cartCookie";
import { getProducts } from "@/lib/queries";

export type CartResult = { ok: true } | { ok: false; message: string };

export async function addToCart(variantId: string): Promise<CartResult> {
  const { products } = await getProducts();
  const product = products.find((p) => p.variants.some((v) => v.id === variantId));
  const stock = product?.in_stock ? product.variants.find((v) => v.id === variantId)!.stock : 0;
  if (stock < 1) return { ok: false, message: "Sorry, this just sold out." };

  const cart = await readCart();
  const line = cart.find((e) => e.variantId === variantId);
  const limit = Math.min(MAX_QUANTITY, stock);
  if (line) {
    if (line.quantity >= limit) return { ok: false, message: `You already have ${line.quantity} in your cart, the most we can sell you right now.` };
    line.quantity += 1;
  } else {
    if (cart.length >= MAX_LINES) return { ok: false, message: `A cart can hold ${MAX_LINES} different products. Please check out first.` };
    cart.push({ variantId, quantity: 1 });
  }
  await writeCart(cart);
  return { ok: true };
}

/** Plain form action, so the cart page also works without JavaScript. */
export async function setQuantity(variantId: string, quantity: number) {
  const n = Math.min(MAX_QUANTITY, Math.max(0, Math.trunc(Number(quantity)) || 0));
  await writeCart((await readCart()).flatMap((e) => (e.variantId !== variantId ? [e] : n > 0 ? [{ ...e, quantity: n }] : [])));
}

"use client";

import { useEffect } from "react";
import { CART_EVENT } from "@/components/cart/CartLink";
import { CART_COOKIE } from "@/lib/cartCookie";

/** Refreshes the header count when `signature` changes. With `clear`, empties the cart (after payment). */
export default function CartChanged({ signature, clear = false }: { signature: string; clear?: boolean }) {
  useEffect(() => {
    if (clear) document.cookie = `${CART_COOKIE}=; path=/; max-age=0`;
    window.dispatchEvent(new Event(CART_EVENT));
  }, [signature, clear]);
  return null;
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { BagIcon } from "@/components/ui/icons";
import { CART_COOKIE, cartCount, parseCart } from "@/lib/cartCookie";

/** Tell the header the cart changed. */
export const CART_EVENT = "cart-changed";

const readCount = () => {
  const raw = document.cookie.split("; ").find((c) => c.startsWith(`${CART_COOKIE}=`))?.slice(CART_COOKIE.length + 1);
  return cartCount(parseCart(raw ? decodeURIComponent(raw) : undefined));
};

export default function CartLink() {
  const pathname = usePathname();
  const [count, setCount] = useState(0);

  useEffect(() => {
    const update = () => setCount(readCount());
    update();
    window.addEventListener(CART_EVENT, update);
    return () => window.removeEventListener(CART_EVENT, update);
  }, [pathname]);

  return (
    <Link href="/cart" aria-label={count ? `Cart, ${count} ${count === 1 ? "item" : "items"}` : "Cart"} className="relative grid h-12 w-12 place-items-center rounded-full text-ink-deep transition hover:bg-surface">
      <BagIcon />
      {count > 0 && <span aria-hidden className="absolute right-0.5 top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-xs font-semibold text-canvas">{count}</span>}
    </Link>
  );
}

import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { setQuantity } from "@/app/cart/actions";
import CartChanged from "@/components/cart/CartChanged";
import Totals from "@/components/cart/Totals";
import ButtonLink from "@/components/ui/Button";
import { getCart } from "@/lib/cart";
import { MAX_QUANTITY } from "@/lib/cartCookie";
import { formatPaise, formatPrice } from "@/lib/format";
import { siteConfig } from "@/lib/siteConfig";

export const metadata: Metadata = { title: "Cart" };

export default async function CartPage() {
  const cart = await getCart();
  const signature = cart.lines.map((l) => `${l.variantId}.${l.quantity}`).join("~");

  if (cart.lines.length === 0) {
    return (
      <div className="container py-16 md:py-24">
        <CartChanged signature={signature} />
        <h1 className="text-4xl">Your cart is empty</h1>
        <ButtonLink href="/shop" className="mt-6">Shop the range</ButtonLink>
      </div>
    );
  }

  const step = "grid h-11 w-11 place-items-center rounded-full text-xl text-ink-deep hover:bg-surface-strong disabled:opacity-35";
  return (
    <div className="container pt-6 md:pt-12">
      <CartChanged signature={signature} />
      <h1 className="text-4xl md:text-5xl">Cart</h1>
      <div className="mt-8 grid gap-10 md:grid-cols-[1fr_20rem] md:gap-14">
        <ul className="divide-y divide-surface-strong border-y border-surface-strong">
          {cart.lines.map((l) => (
            <li key={l.variantId} className="flex gap-4 py-5">
              <div className="relative h-24 w-20 shrink-0 overflow-hidden rounded-xl bg-surface">
                {l.image && <Image src={l.image.url} alt="" fill sizes="80px" className="object-cover" />}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex justify-between gap-3">
                  <div>
                    <Link href={`/product/${l.slug}`} className="font-medium text-ink-deep hover:underline">{l.name}</Link>
                    {l.options && <p className="text-[15px] text-ink/75">{l.options}</p>}
                  </div>
                  <p className="font-semibold text-ink-deep">{formatPaise(l.unitPaise * l.quantity)}</p>
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <div className="flex items-center rounded-full border border-surface-strong bg-surface">
                    <form action={setQuantity.bind(null, l.variantId, l.quantity - 1)}>
                      <button className={step} disabled={l.quantity <= 1} aria-label={`One less ${l.name}`}>−</button>
                    </form>
                    <span className="min-w-6 text-center text-base font-medium" aria-label="Quantity">{l.quantity}</span>
                    <form action={setQuantity.bind(null, l.variantId, l.quantity + 1)}>
                      <button className={step} disabled={l.quantity >= Math.min(MAX_QUANTITY, l.available)} aria-label={`One more ${l.name}`}>+</button>
                    </form>
                  </div>
                  <form action={setQuantity.bind(null, l.variantId, 0)}>
                    <button className="min-h-[44px] px-2 text-[15px] underline underline-offset-4" aria-label={`Remove ${l.name}`}>Remove</button>
                  </form>
                </div>
                {l.quantity > l.available && (
                  <p role="alert" className="mt-2 text-[15px] font-medium text-ink-deep">
                    {l.available ? `Only ${l.available} left. Please lower the quantity.` : "Sold out. Please remove it to continue."}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ul>
        <div className="md:sticky md:top-28 md:self-start">
          <Totals {...cart} />
          {cart.shippingPaise > 0 && <p className="mt-3 text-[15px]">Free delivery from {formatPrice(siteConfig.shipping.freeFrom)}.</p>}
          {cart.canCheckout ? (
            <ButtonLink href="/checkout" className="mt-6 min-h-[56px] w-full text-lg">Checkout</ButtonLink>
          ) : (
            <p className="mt-6 rounded-2xl bg-surface p-4 text-base text-ink-deep">Fix the items marked in your cart to check out.</p>
          )}
        </div>
      </div>
    </div>
  );
}

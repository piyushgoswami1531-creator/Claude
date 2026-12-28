import { randomUUID } from "node:crypto";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Totals from "@/components/cart/Totals";
import CheckoutForm from "@/components/checkout/CheckoutForm";
import TestModeNotice from "@/components/checkout/TestModeNotice";
import { getCart } from "@/lib/cart";
import { requireCustomer } from "@/lib/customer";
import { formatPaise } from "@/lib/format";
import { getPaymentProvider } from "@/lib/payments";
import { siteConfig } from "@/lib/siteConfig";

export const metadata: Metadata = { title: "Checkout" };
export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const customer = await requireCustomer("/checkout");
  const [cart, { data: addresses }] = await Promise.all([
    getCart(),
    customer.supabase.from("addresses").select("id, name, phone, line1, line2, city, state, pincode").order("created_at", { ascending: false }).limit(10),
  ]);
  if (!cart.canCheckout) redirect("/cart");
  const provider = getPaymentProvider();

  return (
    <div className="container pt-6 md:pt-12">
      <h1 className="text-4xl md:text-5xl">Checkout</h1>
      <p className="mt-2 break-all text-base text-ink/80">Logged in as {customer.email}.</p>
      {provider?.isTest && <div className="mt-5"><TestModeNotice /></div>}
      {provider ? (
        <CheckoutForm checkoutKey={randomUUID()} totalPaise={cart.totalPaise} totalLabel={formatPaise(cart.totalPaise)} addresses={addresses ?? []} minimumAge={siteConfig.minimumAge}>
          <ul className="mb-4 space-y-2 border-b border-surface-strong pb-4 text-[15px]">
            {cart.lines.map((l) => (
              <li key={l.variantId} className="flex justify-between gap-4">
                <span>{l.quantity} × {l.name}{l.options && `, ${l.options}`}</span>
                <span>{formatPaise(l.unitPaise * l.quantity)}</span>
              </li>
            ))}
          </ul>
          <Totals {...cart} />
        </CheckoutForm>
      ) : (
        <p className="mt-8 max-w-xl rounded-2xl bg-surface p-5 text-base">Online payment isn&apos;t switched on yet, so we can&apos;t take orders. Your cart is saved on this device.</p>
      )}
    </div>
  );
}

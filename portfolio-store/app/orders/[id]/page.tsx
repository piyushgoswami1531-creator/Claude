import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import CartChanged from "@/components/cart/CartChanged";
import Totals from "@/components/cart/Totals";
import TestModeNotice from "@/components/checkout/TestModeNotice";
import OrderActions, { RefreshWhileWaiting } from "@/components/orders/OrderActions";
import { requireCustomer } from "@/lib/customer";
import { formatPaise } from "@/lib/format";
import { ORDER_FIELDS, STATUS_LABEL, canPay, formatDate, type Order, type OrderItem, type Refund } from "@/lib/orders";

export const metadata: Metadata = { title: "Order" };
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ from?: string }> };

export default async function OrderPage({ params: paramsPromise, searchParams: searchParamsPromise }: Props) {
  const params = await paramsPromise;
  const searchParams = await searchParamsPromise;
  if (!/^[0-9a-f-]{36}$/i.test(params.id)) notFound();
  const { supabase, id: userId } = await requireCustomer(`/orders/${params.id}`);
  const { data, error } = await supabase
    .from("orders")
    .select(`${ORDER_FIELDS}, order_items (id, name, size, colour, unit_price_paise, quantity), refunds (id, amount_paise, status, created_at)`)
    .eq("id", params.id)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) notFound();
  const order = data as unknown as Order & { order_items: OrderItem[]; refunds: Refund[] };

  const payable = canPay(order);
  const status = order.status === "pending_payment" && !payable ? "expired" : order.status;
  const justPaid = searchParams.from === "payment" && status === "paid";
  const { address: a } = order;

  return (
    <div className="container max-w-3xl pt-6 md:pt-12">
      {/* The cart is kept until payment works, then emptied once. */}
      {justPaid && <CartChanged signature={order.id} clear />}
      {searchParams.from === "payment" && payable && <RefreshWhileWaiting />}

      <Link href="/orders" className="inline-flex min-h-[44px] items-center text-[15px] underline underline-offset-4">All orders</Link>
      <h1 className="mt-2 text-4xl md:text-5xl">{justPaid ? "Thank you. Your order is in." : STATUS_LABEL[status]}</h1>
      <p className="mt-3 text-base text-ink/80">Order {order.number}, placed {formatDate(order.created_at)}</p>
      {order.is_test && <div className="mt-5"><TestModeNotice /></div>}

      {payable && (
        <>
          <p className="mt-6 text-base">We haven&apos;t received a payment for this order. Your items are held until {formatDate(order.expires_at)}.</p>
          <OrderActions orderId={order.id} />
        </>
      )}
      {status === "expired" && <p className="mt-6 text-base">The payment wasn&apos;t completed in time, so the items went back on sale. If money left your account, contact support with the order number.</p>}

      {order.courier && (status === "shipped" || status === "delivered") && (
        <p className="mt-6 text-base">
          Sent with {order.courier}
          {order.tracking_number && <>, tracking number <span className="break-all font-medium text-ink-deep">{order.tracking_number}</span></>}.{" "}
          {order.tracking_url && <a href={order.tracking_url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">Track parcel</a>}
        </p>
      )}
      {status === "cancelled" && order.cancel_reason && <p className="mt-6 text-base">Reason: {order.cancel_reason}</p>}
      {order.refunds.filter((r) => r.status !== "failed").map((r) => (
        <p key={r.id} className="mt-4 text-base">
          {r.status === "succeeded" ? `We refunded ${formatPaise(r.amount_paise)}. Your bank can take a few days to show it.` : `A refund of ${formatPaise(r.amount_paise)} is being processed.`}
        </p>
      ))}

      <h2 className="mt-12 text-2xl">Items</h2>
      <ul className="mt-4 divide-y divide-surface-strong border-y border-surface-strong">
        {order.order_items.map((i) => (
          <li key={i.id} className="flex justify-between gap-4 py-4">
            <span>
              <span className="block font-medium text-ink-deep">{i.name}</span>
              <span className="text-[15px] text-ink/75">{[i.size, i.colour, `Quantity ${i.quantity}`].filter(Boolean).join(", ")}</span>
            </span>
            <span className="font-medium text-ink-deep">{formatPaise(i.unit_price_paise * i.quantity)}</span>
          </li>
        ))}
      </ul>
      <div className="mt-6"><Totals subtotalPaise={order.subtotal_paise} shippingPaise={order.shipping_paise} totalPaise={order.total_paise} /></div>

      <h2 className="mt-12 text-2xl">Delivery address</h2>
      <address className="mt-3 text-base not-italic leading-relaxed">
        {a.name}<br />{a.line1}{a.line2 && <>, {a.line2}</>}<br />{a.city}, {a.state} {a.pincode}<br />{a.phone}
      </address>
    </div>
  );
}

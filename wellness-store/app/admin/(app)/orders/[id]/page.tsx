import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Totals from "@/components/cart/Totals";
import { CopyAddress, OrderSteps } from "@/components/admin/OrderSteps";
import PaymentCard from "@/components/admin/PaymentCard";
import { requireAdmin } from "@/lib/admin";
import { getAdminOrder } from "@/lib/adminOrders";
import { formatPaise } from "@/lib/format";
import { STATUS_LABEL, canPay, formatDate } from "@/lib/orders";

export const metadata: Metadata = { title: "Order" };
export const dynamic = "force-dynamic";

export default async function AdminOrderPage({ params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const { supabase } = await requireAdmin();
  if (!/^[0-9a-f-]{36}$/i.test(params.id)) notFound();
  const order = await getAdminOrder(supabase, params.id);
  if (!order) notFound();

  const status = order.status === "pending_payment" && !canPay(order) ? "expired" : order.status;
  const { address: a } = order;
  const lines = [a.name, a.line1, a.line2, `${a.city}, ${a.state} ${a.pincode}`, a.phone].filter(Boolean);
  // Attempts that never took money aren't worth showing.
  const payments = order.payments.filter((p) => p.status === "succeeded" || p.needs_refund);
  const heading = "font-sans text-xl font-semibold text-ink-deep";

  return (
    <div className="mx-auto max-w-2xl">
      <Link href="/admin/orders" className="inline-flex min-h-[48px] items-center text-base underline underline-offset-4">All orders</Link>
      <h1 className="mt-2 text-3xl">{STATUS_LABEL[status]}</h1>
      <p className="mt-2 text-base text-ink/80">Order {order.number}, {formatDate(order.created_at)}</p>
      {order.is_test && <p className="mt-4 rounded-2xl border border-dashed border-primary px-4 py-3 text-base text-ink-deep"><strong>Test order.</strong> No money was taken. Don&apos;t send it.</p>}
      {order.cancel_reason && <p className="mt-4 text-base">Reason: {order.cancel_reason}</p>}

      <section className="mt-8">
        <h2 className={heading}>Items</h2>
        <ul className="mt-3 divide-y divide-surface-strong border-y border-surface-strong">
          {order.order_items.map((i) => (
            <li key={i.id} className="flex items-center gap-4 py-4">
              <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-full text-lg font-semibold ${i.quantity > 1 ? "bg-primary text-canvas" : "bg-surface-strong text-ink-deep"}`}>{i.quantity}×</span>
              <span className="min-w-0 flex-1">
                <span className="block text-lg font-medium text-ink-deep">{i.name}</span>
                <span className="block text-base text-ink/75">{[i.size, i.colour].filter(Boolean).join(", ")}</span>
              </span>
              <span className="text-base">{formatPaise(i.unit_price_paise * i.quantity)}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-8">
        <h2 className={heading}>Send to</h2>
        <address className="mt-3 text-lg not-italic leading-relaxed text-ink-deep">{lines.map((l, n) => <span key={n} className="block">{l}</span>)}</address>
        <CopyAddress text={lines.join("\n")} />
      </section>

      <OrderSteps key={`${order.status}-${order.courier}-${order.tracking_number}-${order.tracking_url}`} orderId={order.id} status={status} tracking={{ courier: order.courier, number: order.tracking_number, url: order.tracking_url }} />

      <section className="mt-10">
        <h2 className={heading}>Payment</h2>
        <div className="mt-3"><Totals subtotalPaise={order.subtotal_paise} shippingPaise={order.shipping_paise} totalPaise={order.total_paise} /></div>
        {payments.length === 0 && <p className="mt-4 text-base">No payment received.</p>}
        {payments.map((p) => <PaymentCard key={`${p.id}-${p.refunds.length}`} payment={p} />)}
        <p className="mt-4 break-all text-base text-ink/80">Customer: {order.email || "account deleted"}</p>
      </section>

      {order.order_events.length > 0 && (
        <details className="mt-10 border-t border-surface-strong pt-4">
          <summary className="min-h-[48px] cursor-pointer text-base font-medium text-ink-deep">History</summary>
          <ul className="space-y-3 text-[15px]">
            {order.order_events.map((e) => (
              <li key={e.id}>
                <span className="block text-ink-deep">{e.action}</span>
                <span className="block break-all text-ink/75">{formatDate(e.created_at)}, {e.actor}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

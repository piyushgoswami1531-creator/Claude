"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { cancelAndRefund, moveOrder, type OrderResult, type Tracking } from "@/app/admin/_actions/orders";
import { useToast } from "@/components/admin/Toast";
import type { OrderStatus } from "@/lib/orders";

const primary = "h-14 w-full rounded-full bg-primary text-lg font-semibold text-canvas disabled:opacity-50";
const outline = "h-14 w-full rounded-full border border-surface-strong text-base font-medium text-ink-deep disabled:opacity-50";
const field = "mt-1 h-14 w-full rounded-2xl border border-surface-strong bg-surface px-4 text-lg text-ink-deep";

/** Runs an action, shows how it went and reloads the order. */
export function useOrderAction() {
  const router = useRouter();
  const toast = useToast();
  const [busy, start] = useTransition();
  const run = (action: () => Promise<OrderResult>) =>
    start(async () => {
      try {
        const res = await action();
        toast(res.message, res.ok ? "success" : "error");
      } catch {
        toast("No connection. Check the order before trying again.", "error");
      }
      router.refresh();
    });
  return { busy, run };
}

const UNDO: Partial<Record<OrderStatus, { to: OrderStatus; label: string }>> = {
  packed: { to: "paid", label: "Not packed yet? Go back" },
  shipped: { to: "packed", label: "Not sent yet? Go back" },
  delivered: { to: "shipped", label: "Not delivered yet? Go back" },
};

type Props = { orderId: string; status: OrderStatus; tracking: Tracking };

/** The next step for an order, plus undo and cancel. */
export function OrderSteps({ orderId, status, tracking }: Props) {
  const { busy, run } = useOrderAction();
  const [details, setDetails] = useState(tracking);
  const [open, setOpen] = useState<"tracking" | "cancel" | null>(null);
  const [reason, setReason] = useState("");
  const [restock, setRestock] = useState(status !== "shipped"); // a returned parcel needs checking first
  const undo = UNDO[status];
  const canCancel = status === "paid" || status === "packed" || status === "shipped";
  if (!undo && !canCancel) return null;

  const trackingForm = (label: string) => (
    <form onSubmit={(e) => { e.preventDefault(); run(() => moveOrder(orderId, status, "shipped", details)); }} className="space-y-4">
      <label className="block text-base">Courier<input required maxLength={60} value={details.courier} onChange={(e) => setDetails({ ...details, courier: e.target.value })} className={field} /></label>
      <label className="block text-base">Tracking number (optional)<input maxLength={60} value={details.number} onChange={(e) => setDetails({ ...details, number: e.target.value })} className={field} /></label>
      <label className="block text-base">Tracking link (optional)<input type="url" maxLength={300} placeholder="https://" value={details.url} onChange={(e) => setDetails({ ...details, url: e.target.value })} className={field} /></label>
      <button disabled={busy} className={primary}>{label}</button>
    </form>
  );

  return (
    <section className="mt-10 space-y-3 rounded-3xl border border-surface-strong p-4" aria-label="Next step">
      {status === "paid" && <button type="button" disabled={busy} onClick={() => run(() => moveOrder(orderId, "paid", "packed"))} className={primary}>Mark as packed</button>}
      {status === "packed" && trackingForm("Mark as sent")}
      {status === "shipped" && (
        <>
          <p className="text-base">Sent with {tracking.courier}{tracking.number && `, ${tracking.number}`}</p>
          <button type="button" disabled={busy} onClick={() => run(() => moveOrder(orderId, "shipped", "delivered"))} className={primary}>Mark as delivered</button>
          {open === "tracking" ? trackingForm("Save tracking details") : <button type="button" disabled={busy} onClick={() => setOpen("tracking")} className={outline}>Change tracking details</button>}
        </>
      )}
      {undo && <button type="button" disabled={busy} onClick={() => run(() => moveOrder(orderId, status, undo.to))} className="h-12 w-full text-base underline underline-offset-4 disabled:opacity-50">{undo.label}</button>}

      {canCancel && open !== "cancel" && <button type="button" disabled={busy} onClick={() => setOpen("cancel")} className={outline}>{status === "shipped" ? "Parcel came back" : "Cancel and refund"}</button>}
      {canCancel && open === "cancel" && (
        <form onSubmit={(e) => { e.preventDefault(); run(() => cancelAndRefund(orderId, status, reason, restock)); }} className="space-y-4 border-t border-surface-strong pt-4">
          <p className="text-base">This cancels the order and refunds everything that hasn&apos;t been refunded yet. It can&apos;t be undone.</p>
          <label className="block text-base">Reason (the customer sees this)<input required maxLength={200} value={reason} onChange={(e) => setReason(e.target.value)} className={field} /></label>
          <label className="flex min-h-[48px] items-center gap-3 text-base"><input type="checkbox" checked={restock} onChange={(e) => setRestock(e.target.checked)} className="h-6 w-6 shrink-0 accent-primary" />Put the items back in stock</label>
          <button disabled={busy} className={primary}>{busy ? "Please wait…" : "Cancel order and refund"}</button>
          <button type="button" disabled={busy} onClick={() => setOpen(null)} className={outline}>Keep the order</button>
        </form>
      )}
    </section>
  );
}

export function CopyAddress({ text }: { text: string }) {
  const toast = useToast();
  const copy = () => navigator.clipboard.writeText(text).then(() => toast("Address copied"), () => toast("Couldn't copy. Please select the address instead.", "error"));
  return <button type="button" onClick={copy} className="mt-3 h-12 rounded-full border border-surface-strong px-6 text-base font-medium text-ink-deep">Copy address</button>;
}

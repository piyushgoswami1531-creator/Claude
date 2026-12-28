"use client";

import { useState } from "react";
import { checkRefund, refundPayment, settleWrongPayment } from "@/app/admin/_actions/orders";
import { useOrderAction } from "@/components/admin/OrderSteps";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import type { AdminPayment } from "@/lib/adminOrders";
import { formatPaise } from "@/lib/format";

const REFUND_LABEL = { pending: "not confirmed yet", succeeded: "sent", failed: "refused" };
const button = "h-14 w-full rounded-full text-base font-semibold disabled:opacity-50";

/** One payment, its refunds, and a way to refund the rest. */
export default function PaymentCard({ payment }: { payment: AdminPayment }) {
  const { busy, run } = useOrderAction();
  const left = payment.amount_paise - payment.refunds.reduce((n, r) => n + (r.status === "failed" ? 0 : r.amount_paise), 0);
  const [amount, setAmount] = useState(String(left / 100));
  const [open, setOpen] = useState(false);
  // Set when the owner is asked to confirm, so confirming twice is one refund.
  const [confirm, setConfirm] = useState<{ id: string; paise: number } | null>(null);
  const [error, setError] = useState("");

  const ask = (paise: number) => {
    if (!Number.isFinite(paise) || paise < 1) return setError("Please enter an amount.");
    if (paise > left) return setError(`You can refund up to ${formatPaise(left)}.`);
    setError("");
    setConfirm({ id: crypto.randomUUID(), paise });
  };
  const wrongAmount = payment.status !== "succeeded";

  return (
    <div className={`mt-4 space-y-3 rounded-3xl border p-4 text-base ${payment.needs_refund ? "border-primary" : "border-surface-strong"}`}>
      {wrongAmount ? (
        <>
          <p className="font-medium text-ink-deep">A payment of the wrong amount arrived, so it wasn&apos;t accepted.</p>
          <p>Return it in the payment gateway&apos;s dashboard, then mark it here.</p>
          <button type="button" disabled={busy} onClick={() => run(() => settleWrongPayment(payment.id))} className={`${button} bg-primary text-canvas`}>I&apos;ve returned it</button>
        </>
      ) : (
        <p className="font-medium text-ink-deep">{formatPaise(payment.amount_paise)} received</p>
      )}
      {payment.provider_payment_id && <p className="break-all text-[15px] text-ink/75">Payment id: {payment.provider_payment_id}</p>}

      {payment.refunds.map((r) => (
        <div key={r.id}>
          <p>Refund of {formatPaise(r.amount_paise)}: {REFUND_LABEL[r.status]}</p>
          {r.status === "pending" && <button type="button" disabled={busy} onClick={() => run(() => checkRefund(r.id))} className={`${button} mt-2 border border-surface-strong text-ink-deep`}>Check refund</button>}
        </div>
      ))}

      {!wrongAmount && left > 0 && (payment.needs_refund ? (
        <>
          <p>This money is owed back to the customer.</p>
          <button type="button" disabled={busy} onClick={() => ask(left)} className={`${button} bg-primary text-canvas`}>Refund {formatPaise(left)}</button>
        </>
      ) : open ? (
        <form onSubmit={(e) => { e.preventDefault(); ask(Math.round(Number(amount.replace(/[₹,\s]/g, "")) * 100)); }} className="space-y-3">
          <label className="block">Amount to refund, in rupees
            <input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} className="mt-1 h-14 w-full rounded-2xl border border-surface-strong bg-surface px-4 text-lg text-ink-deep" />
          </label>
          <p className="text-[15px] text-ink/75">The order stays as it is. To stop an order, cancel it instead.</p>
          <button disabled={busy} className={`${button} bg-primary text-canvas`}>Refund</button>
        </form>
      ) : (
        <button type="button" onClick={() => setOpen(true)} className={`${button} border border-surface-strong text-ink-deep`}>Give a refund</button>
      ))}
      {error && <p role="alert" className="font-medium text-ink-deep">{error}</p>}

      <ConfirmDialog
        open={confirm !== null}
        title={`Refund ${formatPaise(confirm?.paise ?? 0)}?`}
        text="The money goes back to the customer. This can't be undone."
        confirmLabel="Yes, refund"
        busy={busy}
        onConfirm={() => { const c = confirm!; run(async () => { const res = await refundPayment(c.id, payment.id, c.paise); setConfirm(null); return res; }); }}
        onCancel={() => setConfirm(null)}
      />
    </div>
  );
}

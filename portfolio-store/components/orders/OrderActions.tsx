"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { cancelOrder, payOrder } from "@/app/checkout/actions";
import { buttonClass } from "@/components/ui/Button";

export default function OrderActions({ orderId }: { orderId: string }) {
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const run = (action: typeof payOrder) =>
    start(async () => {
      setError("");
      const res = await action(orderId); // redirects when it works
      if (res) setError(res.message);
    });

  return (
    <div className="mt-6">
      <div className="flex flex-col gap-3 sm:flex-row">
        <button type="button" disabled={pending} onClick={() => run(payOrder)} className={buttonClass("primary", "disabled:opacity-60")}>Pay now</button>
        <button type="button" disabled={pending} onClick={() => run(cancelOrder)} className={buttonClass("outline", "disabled:opacity-60")}>Cancel order</button>
      </div>
      {error && <p role="alert" className="mt-3 text-base font-medium text-ink-deep">{error}</p>}
    </div>
  );
}

/** Real gateways can confirm a few seconds after the customer returns, so look again a few times. */
export function RefreshWhileWaiting() {
  const router = useRouter();
  const tries = useRef(0);
  useEffect(() => {
    const timer = setInterval(() => {
      if (++tries.current > 10) clearInterval(timer);
      else router.refresh();
    }, 3000);
    return () => clearInterval(timer);
  }, [router]);
  return null;
}

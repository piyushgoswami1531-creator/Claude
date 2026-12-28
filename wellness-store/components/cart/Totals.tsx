import { formatPaise } from "@/lib/format";

type Props = { subtotalPaise: number; shippingPaise: number; totalPaise: number };

export default function Totals({ subtotalPaise, shippingPaise, totalPaise }: Props) {
  return (
    <dl className="space-y-2 text-base">
      <div className="flex justify-between"><dt>Products</dt><dd>{formatPaise(subtotalPaise)}</dd></div>
      <div className="flex justify-between"><dt>Delivery</dt><dd>{shippingPaise ? formatPaise(shippingPaise) : "Free"}</dd></div>
      <div className="flex justify-between border-t border-surface-strong pt-3 text-lg font-semibold text-ink-deep"><dt>Total</dt><dd>{formatPaise(totalPaise)}</dd></div>
      <p className="text-sm text-ink/75">Inclusive of all taxes.</p>
    </dl>
  );
}

import { formatPaise } from "@/lib/format";
import type { OrderStatus } from "@/lib/orders";
import { siteConfig } from "@/lib/siteConfig";

export type EmailKind = "paid" | "shipped" | "cancelled" | "refunded" | "owner_new_order";
export type OutboxRow = { id: number; order_id: string; kind: EmailKind; ref: string };
export type EmailOrder = {
  id: string;
  number: string;
  email: string;
  status: OrderStatus;
  is_test: boolean;
  total_paise: number;
  courier: string;
  tracking_number: string;
  tracking_url: string;
  cancel_reason: string;
  order_items: { quantity: number }[];
  refunds: { id: string; amount_paise: number }[];
};

/**
 * What each email says. Emails show up on lock screens and shared computers, so
 * they NEVER name a product or say what the shop sells. Returns null when the
 * message is out of date.
 */
export function orderEmail(row: Pick<OutboxRow, "kind" | "ref">, o: EmailOrder): { subject: string; text: string } | null {
  const site = siteConfig.url.replace(/\/$/, "");
  const link = `${site}/orders/${o.id}`;
  const write = (subject: string, lines: string[]) => ({
    subject: (o.is_test ? "[Test] " : "") + subject,
    text: [...(o.is_test ? ["This is a test order. No money was taken and nothing will be delivered."] : []), ...lines].join("\n\n") + `\n\n${siteConfig.name}\n`,
  });

  switch (row.kind) {
    case "paid":
      return write(`Order ${o.number} confirmed`, [`Thank you. We've received your payment of ${formatPaise(o.total_paise)}.`, "We'll email you again when your parcel is on its way.", `See your order: ${link}`]);
    case "shipped": {
      if (o.status !== "shipped" && o.status !== "delivered") return null;
      const tracking = `Sent with ${o.courier}${o.tracking_number ? `, tracking number ${o.tracking_number}` : ""}.`;
      return write(`Order ${o.number} is on its way`, [tracking, ...(o.tracking_url ? [`Track your parcel: ${o.tracking_url}`] : []), `See your order: ${link}`]);
    }
    case "cancelled":
      return write(`Order ${o.number} cancelled`, ["We've cancelled this order. Anything you paid that hasn't been refunded yet will be sent back to you.", `See the reason: ${link}`]);
    case "refunded": {
      const refund = o.refunds.find((r) => r.id === row.ref);
      if (!refund) return null;
      return write(`Refund for order ${o.number}`, [`We've refunded ${formatPaise(refund.amount_paise)}. Your bank can take a few days to show it.`, `See your order: ${link}`]);
    }
    case "owner_new_order": {
      const items = o.order_items.reduce((n, i) => n + i.quantity, 0);
      return write(`New order ${o.number}`, [`${items} ${items === 1 ? "item" : "items"}, ${formatPaise(o.total_paise)}, paid.`, `Pack it: ${site}/admin/orders/${o.id}`]);
    }
  }
}

import "server-only";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createServiceClient } from "@/lib/supabase/server";

export type OrderStatus = "pending_payment" | "paid" | "packed" | "shipped" | "delivered" | "cancelled" | "expired";

export type OrderAddress = { name: string; phone: string; line1: string; line2: string; city: string; state: string; pincode: string };

export type Order = {
  id: string;
  number: string;
  email: string;
  status: OrderStatus;
  is_test: boolean;
  subtotal_paise: number;
  shipping_paise: number;
  total_paise: number;
  address: OrderAddress;
  created_at: string;
  expires_at: string;
  courier: string;
  tracking_number: string;
  tracking_url: string;
  cancel_reason: string;
};

export type Refund = { id: string; amount_paise: number; status: "pending" | "succeeded" | "failed"; created_at: string };

export type OrderItem = { id: number; name: string; size: string; colour: string; unit_price_paise: number; quantity: number };

export const ORDER_FIELDS = "id, number, email, status, is_test, subtotal_paise, shipping_paise, total_paise, address, created_at, expires_at, courier, tracking_number, tracking_url, cancel_reason";

export const STATUS_LABEL: Record<OrderStatus, string> = {
  pending_payment: "Waiting for payment",
  paid: "Paid",
  packed: "Packed",
  shipped: "On its way",
  delivered: "Delivered",
  cancelled: "Cancelled",
  expired: "Payment not completed",
};

export const canPay = (o: Pick<Order, "status" | "expires_at">) => o.status === "pending_payment" && new Date(o.expires_at) > new Date();

export const formatDate = (iso: string) =>
  new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(new Date(iso));

/** Gives back stock from abandoned checkouts. Best effort: browsing must not depend on it. */
export async function releaseExpiredOrders() {
  if (!isSupabaseConfigured || !process.env.SUPABASE_SERVICE_ROLE_KEY) return;
  const { error } = await createServiceClient().rpc("release_expired_orders");
  if (error) console.error("Releasing expired orders failed:", error.message);
}

import "server-only";
import { requireCustomer } from "@/lib/customer";
import { getPaymentProvider } from "@/lib/payments";
import { createServiceClient } from "@/lib/supabase/server";

/** A test payment that belongs to the logged-in customer, or null. Always null with a real gateway. */
export async function getTestPayment(ref: string) {
  const customer = await requireCustomer("/orders");
  if (getPaymentProvider()?.id !== "test") return null;
  const { data } = await createServiceClient()
    .from("payments")
    .select("order_id, amount_paise, orders!inner (number, user_id)")
    .eq("provider", "test")
    .eq("provider_order_id", ref)
    .eq("orders.user_id", customer.id)
    .maybeSingle();
  if (!data) return null;
  const order = data.orders as unknown as { number: string };
  return { order_id: data.order_id as string, amount_paise: data.amount_paise as number, number: order.number };
}

import "server-only";
import { ORDER_FIELDS, type Order, type OrderItem, type Refund } from "@/lib/orders";
import type { createSessionClient } from "@/lib/supabase/server";

type Client = Awaited<ReturnType<typeof createSessionClient>>;

/** The lists on the orders page. `status: null` lists are built differently below. */
export const VIEWS = {
  pack: { label: "To pack", status: "paid", empty: "Nothing to pack. New paid orders show up here." },
  send: { label: "To send", status: "packed", empty: "Nothing waiting to be sent." },
  way: { label: "On the way", status: "shipped", empty: "No parcels on the way." },
  refund: { label: "Refunds", status: null, empty: "No refunds to do." },
  all: { label: "All", status: null, empty: "No orders yet." },
} as const;
export type View = keyof typeof VIEWS;

export const PAGE_SIZE = 30;

export type OrderRow = Pick<Order, "id" | "number" | "status" | "is_test" | "total_paise" | "address" | "created_at" | "expires_at"> & {
  order_items: { quantity: number }[];
};

export type AdminPayment = {
  id: string;
  provider: string;
  provider_payment_id: string | null;
  amount_paise: number;
  status: "created" | "succeeded" | "failed";
  needs_refund: boolean;
  refunds: Refund[];
};

export type AdminOrder = Order & {
  order_items: OrderItem[];
  payments: AdminPayment[];
  order_events: { id: number; actor: string; action: string; created_at: string }[];
};

/** Orders with money owed back, or a refund the gateway hasn't confirmed. */
async function refundOrderIds(supabase: Client) {
  const [owed, pending] = await Promise.all([
    supabase.from("payments").select("order_id").eq("needs_refund", true).limit(200),
    supabase.from("refunds").select("order_id").eq("status", "pending").limit(200),
  ]);
  if (owed.error ?? pending.error) throw new Error((owed.error ?? pending.error)!.message);
  return [...new Set([...owed.data!, ...pending.data!].map((r) => r.order_id as string))];
}

export async function getOrderCounts(supabase: Client) {
  const count = async (status: string) => {
    const { count: n, error } = await supabase.from("orders").select("id", { count: "exact", head: true }).eq("status", status);
    if (error) throw new Error(error.message || "Couldn't count orders");
    return n ?? 0;
  };
  const [pack, send, way, refunds] = await Promise.all([count("paid"), count("packed"), count("shipped"), refundOrderIds(supabase)]);
  return { pack, send, way, refund: refunds.length };
}

/** One page of orders. A search looks through every order, whatever the view. */
export async function getOrders(supabase: Client, view: View, search: string, page: number) {
  // Only characters found in order numbers, emails and phone numbers, so a
  // search can't change the meaning of the filter.
  const q = search.replace(/[^A-Za-z0-9@.+-]/g, "").slice(0, 100);
  if (search && !q) return { orders: [], hasMore: false };
  let query = supabase.from("orders").select("id, number, status, is_test, total_paise, address, created_at, expires_at, order_items (quantity)");

  if (q) {
    const phone = q.replace(/\D/g, "").slice(-10);
    const filters = [`number.ilike."*${q}*"`, `email.ilike."*${q}*"`];
    if (phone.length >= 5) filters.push(`address->>phone.ilike."*${phone}*"`);
    query = query.or(filters.join(","));
  } else if (view === "refund") {
    query = query.in("id", await refundOrderIds(supabase));
  } else if (view !== "all") {
    query = query.eq("status", VIEWS[view].status);
  }

  // Work lists start with whoever has waited longest.
  const oldestFirst = !q && view !== "all";
  const from = (page - 1) * PAGE_SIZE;
  const { data, error } = await query.order("created_at", { ascending: oldestFirst }).order("id").range(from, from + PAGE_SIZE); // one extra, to know if there's more
  if (error) throw new Error(error.message);
  const rows = data as unknown as OrderRow[];
  return { orders: rows.slice(0, PAGE_SIZE), hasMore: rows.length > PAGE_SIZE };
}

export async function getAdminOrder(supabase: Client, id: string): Promise<AdminOrder | null> {
  const { data, error } = await supabase
    .from("orders")
    .select(
      `${ORDER_FIELDS}, order_items (id, name, size, colour, unit_price_paise, quantity), payments (id, provider, provider_payment_id, amount_paise, status, needs_refund, refunds (id, amount_paise, status, created_at)), order_events (id, actor, action, created_at)`,
    )
    .eq("id", id)
    .order("id", { referencedTable: "order_events" })
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data as unknown as AdminOrder | null;
}

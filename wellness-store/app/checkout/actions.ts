"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { parseAddress, type AddressInput } from "@/lib/address";
import { FREE_SHIPPING_FROM_PAISE, SHIPPING_PAISE, getCart } from "@/lib/cart";
import { requireCustomer } from "@/lib/customer";
import { canPay, releaseExpiredOrders, type Order } from "@/lib/orders";
import { getPaymentProvider } from "@/lib/payments";
import { CATALOG_TAG } from "@/lib/queries";
import { createServiceClient } from "@/lib/supabase/server";
import { orderOnWhatsApp } from "@/lib/whatsapp";

export type CheckoutResult = { message: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ADDRESS_FIELDS = "name, phone, line1, line2, city, state, pincode";

/** Starts a payment for an open order and sends the customer to the gateway. */
async function goToPayment(order: Pick<Order, "id" | "number" | "total_paise" | "email" | "address">): Promise<CheckoutResult> {
  const provider = orderOnWhatsApp ? null : getPaymentProvider();
  if (!provider) return { message: "Payments aren't available right now. Please try again later." };
  let redirectUrl: string;
  try {
    const payment = await provider.createPayment({
      orderId: order.id,
      orderNumber: order.number,
      amountPaise: order.total_paise,
      email: order.email,
      phone: order.address.phone,
    });
    const { error } = await createServiceClient()
      .from("payments")
      .insert({ order_id: order.id, provider: provider.id, provider_order_id: payment.providerOrderId, amount_paise: order.total_paise });
    if (error) throw new Error(error.message);
    redirectUrl = payment.redirectUrl;
  } catch (e) {
    console.error("Starting a payment failed:", e);
    return { message: "Couldn't start the payment. Your order is saved under My orders, where you can try again." };
  }
  redirect(redirectUrl);
}

export async function placeOrder(checkoutKey: string, shownTotalPaise: number, form: FormData): Promise<CheckoutResult> {
  const customer = await requireCustomer("/checkout");
  const provider = orderOnWhatsApp ? null : getPaymentProvider();
  if (!provider) return { message: "Payments aren't available right now. Please try again later." };
  if (!UUID.test(checkoutKey)) return { message: "Please reload the page and try again." };
  if (form.get("adult") !== "yes") return { message: "Please confirm that you are 18 or older." };

  // A saved address (read as the customer, so only their own) or a new one.
  let address: AddressInput;
  const savedId = String(form.get("address_id") ?? "new");
  if (savedId !== "new") {
    const { data } = UUID.test(savedId)
      ? await customer.supabase.from("addresses").select(ADDRESS_FIELDS).eq("id", savedId).maybeSingle()
      : { data: null };
    if (!data) return { message: "That address is no longer saved. Please choose another." };
    address = data as AddressInput;
  } else {
    const parsed = parseAddress(form);
    if (!parsed.ok) return parsed;
    address = parsed.value;
  }

  const cart = await getCart();
  if (cart.lines.length === 0) redirect("/cart");

  await releaseExpiredOrders();
  const { data, error } = await createServiceClient().rpc("place_order", {
    p_user_id: customer.id,
    p_email: customer.email,
    p_checkout_key: checkoutKey,
    p_items: cart.lines.map((l) => ({ variant_id: l.variantId, quantity: l.quantity })),
    p_address: address,
    p_expected_total_paise: Math.trunc(Number(shownTotalPaise)),
    p_shipping_paise: SHIPPING_PAISE,
    p_free_shipping_from_paise: FREE_SHIPPING_FROM_PAISE,
    p_is_test: provider.isTest,
  });
  updateTag(CATALOG_TAG); // stock changed, or what we showed was out of date

  if (error) {
    if (/out_of_stock|bad_cart/.test(error.message)) return { message: "Something in your cart just sold out. Please check your cart and try again." };
    if (/price_changed/.test(error.message)) return { message: "A price has just changed. Please check the new total, then try again." };
    console.error("Placing an order failed:", error.message);
    return { message: "Couldn't place your order. You haven't been charged. Please try again." };
  }

  const order = data as Order;
  if (!canPay(order)) redirect(`/orders/${order.id}`); // this checkout was already used

  if (savedId === "new" && form.get("save_address") === "yes") {
    const { error: saveError } = await customer.supabase.from("addresses").insert({ ...address, user_id: customer.id });
    if (saveError) console.error("Saving an address failed:", saveError.message); // not worth stopping the order
  }
  return goToPayment(order);
}

/** "Pay now" on an unpaid order. */
export async function payOrder(orderId: string): Promise<CheckoutResult> {
  const customer = await requireCustomer("/orders");
  const { data } = UUID.test(orderId)
    ? await customer.supabase.from("orders").select("id, number, email, status, total_paise, address, expires_at").eq("id", orderId).eq("user_id", customer.id).maybeSingle()
    : { data: null };
  if (!data || !canPay(data as Order)) return { message: "This order can't be paid any more. Please order again." };
  return goToPayment(data as Order);
}

export async function cancelOrder(orderId: string): Promise<CheckoutResult> {
  const customer = await requireCustomer("/orders");
  if (!UUID.test(orderId)) return { message: "Order not found." };
  const { data, error } = await createServiceClient().rpc("cancel_unpaid_order", { p_user_id: customer.id, p_order_id: orderId });
  if (error) console.error("Cancelling an order failed:", error.message);
  if (!data) return { message: "This order can't be cancelled here. Please contact support." };
  updateTag(CATALOG_TAG);
  redirect(`/orders/${orderId}`);
}

export async function deleteAddress(id: string) {
  const customer = await requireCustomer("/orders");
  if (UUID.test(id)) await customer.supabase.from("addresses").delete().eq("id", id);
  redirect("/orders");
}

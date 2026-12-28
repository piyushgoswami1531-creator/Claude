"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath, updateTag } from "next/cache";
import { after } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { sendDueEmails } from "@/lib/email";
import type { OrderStatus } from "@/lib/orders";
import { getPaymentProvider } from "@/lib/payments";
import { CATALOG_TAG } from "@/lib/queries";
import { createServiceClient } from "@/lib/supabase/server";

export type OrderResult = { ok: boolean; message: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CHANGED: OrderResult = { ok: false, message: "This order has changed since you opened it. Please check it again." };
const FAILED: OrderResult = { ok: false, message: "That didn't work. Please try again." };

const line = (v: unknown, max: number) => String(v ?? "").trim().replace(/\s+/g, " ").slice(0, max);
const done = (result: OrderResult) => {
  revalidatePath("/admin", "layout"); // the counts in the header too
  after(sendDueEmails);
  return result;
};

export type Tracking = { courier: string; number: string; url: string };

export async function moveOrder(orderId: string, from: OrderStatus, to: OrderStatus, tracking?: Tracking): Promise<OrderResult> {
  const { user } = await requireAdmin();
  if (!UUID.test(orderId)) return FAILED;
  const courier = line(tracking?.courier, 60), number = line(tracking?.number, 60), url = line(tracking?.url, 300);
  if (tracking && !courier) return { ok: false, message: "Please enter the courier's name." };
  if (url && !/^https:\/\/[^\s/]+\.[^\s]+$/i.test(url)) return { ok: false, message: "The tracking link must start with https://" };

  const { data, error } = await createServiceClient().rpc("move_order", {
    p_order_id: orderId, p_from: from, p_to: to, p_actor: user.email,
    p_courier: courier, p_tracking_number: number, p_tracking_url: url.replace(/^https/i, "https"),
  });
  if (error) {
    console.error("Moving an order failed:", error.message);
    return FAILED;
  }
  return done(data ? { ok: true, message: "Saved" } : CHANGED);
}

/** Asks the gateway to refund, and records the answer. Safe to repeat with the same id. */
async function sendRefund(refund: { id: string; amount_paise: number; payment_id: string }): Promise<OrderResult> {
  const db = createServiceClient();
  const { data: payment } = await db.from("payments").select("provider, provider_payment_id").eq("id", refund.payment_id).single();
  const provider = getPaymentProvider();
  const unknown: OrderResult = { ok: false, message: "The gateway hasn't confirmed the refund yet. Use “Check refund” on this order in a few minutes." };
  if (!payment?.provider_payment_id || !provider || provider.id !== payment.provider) return unknown;

  let answer;
  try {
    answer = await provider.refund({ refundId: refund.id, providerPaymentId: payment.provider_payment_id, amountPaise: refund.amount_paise });
  } catch (e) {
    console.error("Refund not confirmed:", refund.id, e);
    return unknown;
  }
  if (answer.status === "pending") return { ok: true, message: "Refund sent. The gateway is still processing it." };

  const { error } = await db.rpc("finish_refund", { p_refund_id: refund.id, p_status: answer.status, p_provider_refund_id: answer.providerRefundId });
  if (error) {
    console.error("Recording a refund failed:", refund.id, error.message);
    return unknown;
  }
  return answer.status === "succeeded" ? { ok: true, message: "Refund sent" } : { ok: false, message: "The gateway refused the refund. Try again, or refund it in the gateway's dashboard." };
}

async function refund(refundId: string, paymentId: string, amountPaise: number, actor: string): Promise<OrderResult> {
  const db = createServiceClient();
  // Check before reserving the money, so a refund isn't left hanging.
  const { data: payment } = await db.from("payments").select("provider").eq("id", paymentId).maybeSingle();
  if (!payment) return FAILED;
  if (getPaymentProvider()?.id !== payment.provider) return { ok: false, message: "The gateway that took this payment isn't connected, so it can't be refunded from here right now." };

  const { data, error } = await db.rpc("start_refund", { p_refund_id: refundId, p_payment_id: paymentId, p_amount_paise: amountPaise, p_actor: actor });
  if (error) {
    if (/too_much/.test(error.message)) return { ok: false, message: "That's more than is left to refund." };
    console.error("Starting a refund failed:", error.message);
    return FAILED;
  }
  if (data.status === "succeeded") return { ok: true, message: "Refund sent" }; // a repeated tap
  if (data.status === "failed") return { ok: false, message: "That refund was refused. Please try again." };
  return sendRefund(data);
}

/** `refundId` is made by the page, so a double tap is one refund. */
export async function refundPayment(refundId: string, paymentId: string, amountPaise: number): Promise<OrderResult> {
  const { user } = await requireAdmin();
  if (!UUID.test(refundId) || !UUID.test(paymentId) || !Number.isSafeInteger(amountPaise) || amountPaise < 1) return { ok: false, message: "Please enter an amount to refund." };
  return done(await refund(refundId, paymentId, amountPaise, user.email!));
}

export async function checkRefund(refundId: string): Promise<OrderResult> {
  await requireAdmin();
  if (!UUID.test(refundId)) return FAILED;
  const { data } = await createServiceClient().from("refunds").select("id, amount_paise, payment_id, status").eq("id", refundId).maybeSingle();
  if (!data) return FAILED;
  if (data.status !== "pending") return done({ ok: true, message: "This refund is already finished." });
  return done(await sendRefund(data));
}

/** Cancels a paid order and refunds whatever hasn't been refunded yet. */
export async function cancelAndRefund(orderId: string, from: OrderStatus, reason: string, restock: boolean): Promise<OrderResult> {
  const { user } = await requireAdmin();
  if (!UUID.test(orderId)) return FAILED;
  const why = line(reason, 200);
  if (!why) return { ok: false, message: "Please give a reason. The customer will see it." };

  const db = createServiceClient();
  const { data, error } = await db.rpc("cancel_paid_order", { p_order_id: orderId, p_from: from, p_reason: why, p_restock: restock === true, p_actor: user.email });
  if (error) {
    console.error("Cancelling an order failed:", error.message);
    return FAILED;
  }
  if (!data) return done(CHANGED);
  if (restock) updateTag(CATALOG_TAG);

  // From here the money is marked as owed, so if anything below fails the
  // order stays under Refunds.
  const later: OrderResult = { ok: false, message: "Order cancelled, but the refund didn't go through. It's waiting under Refunds." };
  const { data: payments, error: readError } = await db.from("payments").select("id, amount_paise, refunds (amount_paise, status)").eq("order_id", orderId).eq("status", "succeeded").eq("needs_refund", true);
  if (readError) return done(later);
  for (const p of payments) {
    const left = p.amount_paise - p.refunds.reduce((n, r) => n + (r.status === "failed" ? 0 : r.amount_paise), 0);
    if (left > 0 && !(await refund(randomUUID(), p.id, left, user.email!)).ok) return done(later);
  }
  return done({ ok: true, message: "Order cancelled and refund sent" });
}

export async function settleWrongPayment(paymentId: string): Promise<OrderResult> {
  const { user } = await requireAdmin();
  if (!UUID.test(paymentId)) return FAILED;
  const { data, error } = await createServiceClient().rpc("settle_wrong_payment", { p_payment_id: paymentId, p_actor: user.email });
  if (error) console.error("Settling a payment failed:", error.message);
  return done(data ? { ok: true, message: "Marked as returned" } : CHANGED);
}

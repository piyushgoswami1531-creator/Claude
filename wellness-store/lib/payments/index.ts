import "server-only";
import { createTestProvider } from "@/lib/payments/testProvider";
import type { PaymentProvider } from "@/lib/payments/types";
import { createServiceClient } from "@/lib/supabase/server";

/** The gateway chosen in PAYMENTS_PROVIDER, or null while payments are off. */
export function getPaymentProvider(): PaymentProvider | null {
  const secret = process.env.PAYMENTS_WEBHOOK_SECRET;
  if (process.env.PAYMENTS_PROVIDER === "test" && secret && secret.length >= 16) return createTestProvider(secret);
  return null;
}

/**
 * Handles one message from the gateway. This is the only place an order becomes
 * paid. Returns the HTTP status to answer with: gateways re-send after a 5xx.
 */
export async function handlePaymentMessage(rawBody: string, headers: Headers): Promise<{ status: number; result: string }> {
  const provider = getPaymentProvider();
  if (!provider) return { status: 503, result: "payments_off" };

  let event;
  try {
    event = provider.readEvent(rawBody, headers);
  } catch {
    return { status: 400, result: "unreadable" };
  }
  if (event === "invalid") return { status: 401, result: "bad_signature" };
  if (event === null) return { status: 200, result: "ignored" };

  const { data, error } = await createServiceClient().rpc("record_payment_event", {
    p_provider: provider.id,
    p_event_id: event.eventId,
    p_provider_order_id: event.providerOrderId,
    p_provider_payment_id: event.providerPaymentId,
    p_succeeded: event.succeeded,
    p_amount_paise: event.amountPaise,
    p_currency: event.currency,
  });
  if (error) {
    console.error("Recording a payment failed:", error.message);
    return { status: 500, result: "error" };
  }
  if (data === "refund_due" || data === "amount_mismatch") {
    console.error(`Payment ${event.providerPaymentId} needs attention: ${data}`);
  }
  return { status: 200, result: data as string };
}

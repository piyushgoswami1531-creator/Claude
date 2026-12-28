"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { getTestPayment } from "@/app/pay/test/[ref]/data";
import { sendDueEmails } from "@/lib/email";
import { handlePaymentMessage } from "@/lib/payments";
import { signedTestEvent } from "@/lib/payments/testProvider";

/** Plays the gateway: sends the shop a signed message, exactly as a real one would. */
export async function finishTestPayment(ref: string, succeeded: boolean) {
  const payment = await getTestPayment(ref);
  if (!payment) redirect("/orders");
  const { body, headers } = signedTestEvent(
    { eventId: `evt_${randomUUID()}`, providerOrderId: ref, providerPaymentId: `testpay_${randomUUID()}`, succeeded, amountPaise: payment.amount_paise, currency: "INR" },
    process.env.PAYMENTS_WEBHOOK_SECRET!,
  );
  await handlePaymentMessage(body, headers);
  after(sendDueEmails);
  redirect(`/orders/${payment.order_id}?from=payment`);
}

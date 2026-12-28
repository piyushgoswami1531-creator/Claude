import "server-only";
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import type { PaymentEvent, PaymentProvider } from "@/lib/payments/types";

/**
 * A pretend gateway for building and testing. It sends the same kind of signed
 * message a real one does, so the code that marks orders paid is the real code.
 */
export const TEST_SIGNATURE_HEADER = "x-test-signature";

const sign = (body: string, secret: string) => createHmac("sha256", secret).update(body).digest("hex");

export function createTestProvider(secret: string): PaymentProvider {
  return {
    id: "test",
    isTest: true,
    async createPayment() {
      const providerOrderId = `test_${randomUUID()}`;
      return { providerOrderId, redirectUrl: `/pay/test/${providerOrderId}` };
    },
    async refund({ refundId }) {
      return { status: "succeeded", providerRefundId: `testrefund_${refundId}` };
    },
    readEvent(rawBody, headers) {
      const given = Buffer.from(headers.get(TEST_SIGNATURE_HEADER) ?? "");
      const expected = Buffer.from(sign(rawBody, secret));
      if (given.length !== expected.length || !timingSafeEqual(given, expected)) return "invalid";
      return JSON.parse(rawBody) as PaymentEvent;
    },
  };
}

/** The message the pretend gateway sends after the customer chooses a result. */
export function signedTestEvent(event: PaymentEvent, secret: string) {
  const body = JSON.stringify(event);
  return { body, headers: new Headers({ [TEST_SIGNATURE_HEADER]: sign(body, secret) }) };
}

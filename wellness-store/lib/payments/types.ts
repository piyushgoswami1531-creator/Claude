/**
 * What the shop needs from a payment gateway. To connect a real one, add a file
 * next to testProvider.ts that implements this, and list it in index.ts.
 */
export type PaymentRequest = {
  orderId: string;
  orderNumber: string; // the only description to send: never product names
  amountPaise: number;
  email: string;
  phone: string;
};

export type PaymentEvent = {
  eventId: string; // the gateway's id for this message, the same when it is re-sent
  providerOrderId: string;
  providerPaymentId: string;
  succeeded: boolean;
  amountPaise: number;
  currency: string;
};

export interface PaymentProvider {
  id: string;
  /** True when no real money moves. */
  isTest: boolean;
  /** Starts a payment and says where to send the customer. */
  createPayment(request: PaymentRequest): Promise<{ providerOrderId: string; redirectUrl: string }>;
  /** Checks the signature. "invalid" is rejected; null is a genuine message we don't need. */
  readEvent(rawBody: string, headers: Headers): PaymentEvent | null | "invalid";
}

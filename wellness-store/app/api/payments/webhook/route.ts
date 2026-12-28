import { after } from "next/server";
import { sendDueEmails } from "@/lib/email";
import { handlePaymentMessage } from "@/lib/payments";

export const dynamic = "force-dynamic";

/** The payment gateway calls this. The signature is checked over the exact bytes received. */
export async function POST(request: Request) {
  if (Number(request.headers.get("content-length") ?? 0) > 100_000) return new Response(null, { status: 413 });
  const body = await request.text();
  if (body.length > 100_000) return new Response(null, { status: 413 });
  const { status, result } = await handlePaymentMessage(body, request.headers);
  after(sendDueEmails);
  return Response.json({ result }, { status });
}

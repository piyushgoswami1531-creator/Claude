import { handlePaymentMessage } from "@/lib/payments";

export const dynamic = "force-dynamic";

/** The payment gateway calls this. The signature is checked over the exact bytes received. */
export async function POST(request: Request) {
  if (Number(request.headers.get("content-length") ?? 0) > 100_000) return new Response(null, { status: 413 });
  const { status, result } = await handlePaymentMessage(await request.text(), request.headers);
  return Response.json({ result }, { status });
}

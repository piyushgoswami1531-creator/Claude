import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { finishTestPayment } from "@/app/pay/test/[ref]/actions";
import { getTestPayment } from "@/app/pay/test/[ref]/data";
import TestModeNotice from "@/components/checkout/TestModeNotice";
import { buttonClass } from "@/components/ui/Button";
import { formatPaise } from "@/lib/format";

export const metadata: Metadata = { title: "Test payment" };
export const dynamic = "force-dynamic";

export default async function TestPaymentPage({ params: paramsPromise }: { params: Promise<{ ref: string }> }) {
  const params = await paramsPromise;
  const payment = await getTestPayment(params.ref);
  if (!payment) notFound();

  return (
    <div className="container flex flex-col items-center py-12 md:py-20">
      <div className="w-full max-w-md">
        <TestModeNotice />
        <h1 className="mt-8 text-4xl">Pay {formatPaise(payment.amount_paise)}</h1>
        <p className="mt-2 text-base text-ink/80">Order {payment.number}. This page stands in for the real payment gateway.</p>
        <form action={finishTestPayment.bind(null, params.ref, true)} className="mt-8">
          <button className={buttonClass("primary", "min-h-[56px] w-full text-lg")}>Payment works</button>
        </form>
        <form action={finishTestPayment.bind(null, params.ref, false)} className="mt-3">
          <button className={buttonClass("outline", "min-h-[56px] w-full text-lg")}>Payment fails</button>
        </form>
      </div>
    </div>
  );
}

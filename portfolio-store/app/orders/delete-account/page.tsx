import type { Metadata } from "next";
import Link from "next/link";
import DeleteAccountForm from "@/components/orders/DeleteAccountForm";
import { requireCustomer } from "@/lib/customer";

export const metadata: Metadata = { title: "Delete account" };
export const dynamic = "force-dynamic";

export default async function DeleteAccountPage() {
  const { email } = await requireCustomer("/orders/delete-account");
  return (
    <div className="container pt-6 md:pt-12">
      <div className="max-w-xl">
        <Link href="/orders" className="inline-flex min-h-[44px] items-center text-[15px] underline underline-offset-4">My orders</Link>
        <h1 className="mt-2 text-4xl md:text-5xl">Delete your account</h1>
        <p className="mt-4 break-words text-base">This removes the account for {email}. It can&apos;t be undone.</p>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-base">
          <li>Your login, saved addresses and order history are removed.</li>
          <li>Your name, email, phone number and street address are erased from past orders.</li>
          <li>We keep what was sold, the date, the amount and the state, because tax records need them.</li>
          <li>You won&apos;t be able to look up an old order, so save any details you need for a return first.</li>
        </ul>
        <DeleteAccountForm />
      </div>
    </div>
  );
}

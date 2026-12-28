import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { sendCustomerCode, verifyCustomerCode } from "@/app/login/actions";
import CodeLoginForm from "@/components/auth/CodeLoginForm";
import { safeNextPath } from "@/lib/age";
import { getCustomer } from "@/lib/customer";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const metadata: Metadata = { title: "Log in" };
export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams: searchParamsPromise }: { searchParams: Promise<{ next?: string | string[]; deleted?: string }> }) {
  const searchParams = await searchParamsPromise;
  const next = searchParams.next ? safeNextPath(searchParams.next) : "/orders";
  if (await getCustomer()) redirect(next);

  return (
    <div className="container flex flex-col items-center py-12 md:py-20">
      <div className="w-full max-w-sm">
        {searchParams.deleted && <p role="status" className="mb-6 rounded-2xl bg-surface p-4 text-base text-ink-deep">Your account has been deleted.</p>}
        <h1 className="text-4xl">Log in</h1>
        <p className="mb-8 mt-3 text-base leading-relaxed text-ink/80">No password needed. We&apos;ll email you a code. If you&apos;re new, this creates your account.</p>
        {isSupabaseConfigured ? (
          <CodeLoginForm send={sendCustomerCode} verify={verifyCustomerCode.bind(null, next)} />
        ) : (
          <p className="rounded-2xl border border-surface-strong bg-surface p-5 text-base">This is the demo catalogue. Login and checkout need the shop database (see README).</p>
        )}
      </div>
    </div>
  );
}

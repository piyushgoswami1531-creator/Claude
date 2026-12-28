import type { Metadata } from "next";
import Link from "next/link";
import { deleteAddress } from "@/app/checkout/actions";
import { logoutCustomer } from "@/app/login/actions";
import ButtonLink, { buttonClass } from "@/components/ui/Button";
import type { AddressInput } from "@/lib/address";
import { requireCustomer } from "@/lib/customer";
import { formatPaise } from "@/lib/format";
import { STATUS_LABEL, canPay, formatDate, type Order } from "@/lib/orders";

export const metadata: Metadata = { title: "My orders" };
export const dynamic = "force-dynamic";

export default async function OrdersPage() {
  const { supabase, email, id } = await requireCustomer("/orders");
  const [orders, addresses] = await Promise.all([
    supabase.from("orders").select("id, number, status, total_paise, created_at, expires_at").eq("user_id", id).order("created_at", { ascending: false }).limit(50),
    supabase.from("addresses").select("id, name, line1, line2, city, state, pincode").order("created_at", { ascending: false }),
  ]);
  if (orders.error) throw new Error(orders.error.message);
  const list = orders.data as Pick<Order, "id" | "number" | "status" | "total_paise" | "created_at" | "expires_at">[];
  const saved = (addresses.data ?? []) as (AddressInput & { id: string })[];

  return (
    <div className="container max-w-3xl pt-6 md:pt-12">
      <h1 className="text-4xl md:text-5xl">My orders</h1>
      {list.length === 0 ? (
        <div className="mt-6">
          <p className="text-base text-ink/80">You haven&apos;t ordered anything yet.</p>
          <ButtonLink href="/shop" className="mt-5">Shop the range</ButtonLink>
        </div>
      ) : (
        <ul className="mt-8 divide-y divide-surface-strong border-y border-surface-strong">
          {list.map((o) => (
            <li key={o.id}>
              <Link href={`/orders/${o.id}`} className="flex items-center justify-between gap-4 py-5 hover:bg-surface">
                <span>
                  <span className="block font-medium text-ink-deep">{o.number}</span>
                  <span className="block text-[15px] text-ink/75">{formatDate(o.created_at)}</span>
                </span>
                <span className="text-right">
                  <span className="block font-semibold text-ink-deep">{formatPaise(o.total_paise)}</span>
                  <span className="block text-[15px] text-ink/75">{STATUS_LABEL[o.status === "pending_payment" && !canPay(o) ? "expired" : o.status]}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {saved.length > 0 && (
        <section className="mt-14">
          <h2 className="text-2xl">Saved addresses</h2>
          <ul className="mt-4 divide-y divide-surface-strong border-y border-surface-strong">
            {saved.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-4 py-4 text-[15px]">
                <span><span className="block font-medium text-ink-deep">{a.name}</span>{[a.line1, a.line2, a.city, `${a.state} ${a.pincode}`].filter(Boolean).join(", ")}</span>
                <form action={deleteAddress.bind(null, a.id)}>
                  <button className="min-h-[44px] px-2 underline underline-offset-4" aria-label={`Delete address for ${a.name}, ${a.line1}`}>Delete</button>
                </form>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-14">
        <p className="break-all text-base">Logged in as {email}</p>
        <form action={logoutCustomer} className="mt-3"><button className={buttonClass("outline")}>Log out</button></form>
        <Link href="/orders/delete-account" className="mt-4 inline-flex min-h-[44px] items-center text-[15px] underline underline-offset-4">Delete my account</Link>
      </section>
    </div>
  );
}

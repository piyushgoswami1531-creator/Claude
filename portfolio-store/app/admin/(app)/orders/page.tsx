import type { Metadata } from "next";
import Link from "next/link";
import { after } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { VIEWS, getOrderCounts, getOrders, type View } from "@/lib/adminOrders";
import { sendDueEmails } from "@/lib/email";
import { formatPaise } from "@/lib/format";
import { STATUS_LABEL, canPay, formatDate } from "@/lib/orders";

export const metadata: Metadata = { title: "Orders" };
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ view?: string | string[]; q?: string | string[]; page?: string | string[] }> };

export default async function AdminOrdersPage({ searchParams: searchParamsPromise }: Props) {
  const searchParams = await searchParamsPromise;
  const { supabase } = await requireAdmin();
  after(sendDueEmails); // another chance for any that failed
  const view: View = Object.keys(VIEWS).includes(String(searchParams.view)) ? (String(searchParams.view) as View) : "pack";
  const q = String(searchParams.q ?? "").trim().slice(0, 100);
  const page = Math.min(1000, Math.max(1, Math.trunc(Number(searchParams.page)) || 1));
  const [counts, { orders, hasMore }] = await Promise.all([getOrderCounts(supabase), getOrders(supabase, view, q, page)]);
  const pageLink = (n: number) => `/admin/orders?${new URLSearchParams({ ...(q ? { q } : { view }), page: String(n) })}`;

  return (
    <>
      <h1 className="text-3xl">Orders</h1>
      <form action="/admin/orders" className="mt-5 flex gap-2">
        <input type="search" name="q" defaultValue={q} placeholder="Order number, email or phone" aria-label="Find an order" className="h-14 min-w-0 flex-1 rounded-2xl border border-surface-strong bg-surface px-5 text-base text-ink-deep placeholder:text-ink/75" />
        <button className="h-14 rounded-2xl bg-surface-strong px-5 text-base font-medium text-ink-deep">Find</button>
      </form>

      {q ? (
        <p className="mt-5 text-base">
          Results for “{q}”. <Link href="/admin/orders" className="underline underline-offset-4">Clear search</Link>
        </p>
      ) : (
        <nav aria-label="Order lists" className="mt-5 flex flex-wrap gap-2">
          {(Object.keys(VIEWS) as View[]).map((v) => (
            <Link key={v} href={`/admin/orders?view=${v}`} aria-current={v === view ? "page" : undefined} className={`inline-flex min-h-[48px] items-center gap-2 rounded-full border px-4 text-base font-medium ${v === view ? "border-primary bg-primary text-canvas" : "border-surface-strong bg-surface text-ink-deep"}`}>
              {VIEWS[v].label}
              {v !== "all" && counts[v] > 0 && <span className="text-[15px] opacity-80">{counts[v]}</span>}
            </Link>
          ))}
        </nav>
      )}

      {orders.length === 0 ? (
        <p className="mt-6 rounded-3xl border border-dashed border-surface-strong p-8 text-center text-base text-ink/75">{q ? "No order matches that." : page > 1 ? "No more orders." : VIEWS[view].empty}</p>
      ) : (
        <ul className="mt-6 divide-y divide-surface-strong border-y border-surface-strong">
          {orders.map((o) => {
            const items = o.order_items.reduce((n, i) => n + i.quantity, 0);
            return (
              <li key={o.id}>
                <Link href={`/admin/orders/${o.id}`} className="flex items-start justify-between gap-4 py-4 hover:bg-surface">
                  <span className="min-w-0">
                    <span className="block text-lg font-medium text-ink-deep">{o.address.name}</span>
                    <span className="block text-base text-ink/75">{o.address.city} · {items} {items === 1 ? "item" : "items"}</span>
                    <span className="block text-[15px] text-ink/75">{o.number} · {formatDate(o.created_at)}</span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="block text-lg font-semibold text-ink-deep">{formatPaise(o.total_paise)}</span>
                    <span className="block text-[15px] text-ink/75">{STATUS_LABEL[o.status === "pending_payment" && !canPay(o) ? "expired" : o.status]}</span>
                    {o.is_test && <span className="mt-1 inline-block rounded-full border border-dashed border-primary px-2 text-sm text-ink-deep">Test</span>}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {(page > 1 || hasMore) && (
        <div className="mt-6 flex justify-between text-base">
          {page > 1 ? <Link href={pageLink(page - 1)} className="inline-flex min-h-[48px] items-center underline underline-offset-4">Previous</Link> : <span />}
          {hasMore && <Link href={pageLink(page + 1)} className="inline-flex min-h-[48px] items-center underline underline-offset-4">Next</Link>}
        </div>
      )}
    </>
  );
}

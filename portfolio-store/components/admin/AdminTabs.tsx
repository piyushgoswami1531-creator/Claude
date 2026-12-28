"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Products / Orders, with the number of orders that need the owner. */
export default function AdminTabs({ waiting }: { waiting: number }) {
  const onOrders = usePathname().startsWith("/admin/orders");
  const tab = (active: boolean) =>
    `flex h-12 flex-1 items-center justify-center gap-2 border-b-2 text-base font-medium sm:flex-none sm:px-6 ${active ? "border-primary text-ink-deep" : "border-transparent text-ink/75 hover:text-ink-deep"}`;
  return (
    <nav aria-label="Shop manager" className="mx-auto flex max-w-5xl px-4">
      <Link href="/admin" aria-current={onOrders ? undefined : "page"} className={tab(!onOrders)}>Products</Link>
      <Link href="/admin/orders" aria-current={onOrders ? "page" : undefined} className={tab(onOrders)}>
        Orders
        {waiting > 0 && <span className="grid h-6 min-w-6 place-items-center rounded-full bg-primary px-1.5 text-sm font-semibold text-canvas">{waiting}<span className="sr-only"> need you</span></span>}
      </Link>
    </nav>
  );
}

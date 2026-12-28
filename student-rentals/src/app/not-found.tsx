import type { Metadata } from "next";
import Link from "next/link";
import { SiteShell } from "@/components/site-shell";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <SiteShell>
      <div className="wrap py-20 sm:py-28">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">This page is not here</h1>
        <p className="mt-4 max-w-md text-lg text-muted">
          The place may have been taken down, or the link has a typo. There are other places to look at.
        </p>
        <Link href="/listings" className="btn btn-primary mt-8">Find a place</Link>
      </div>
    </SiteShell>
  );
}

"use client";

import { usePathname } from "next/navigation";
import { hasOwnChrome } from "@/lib/chrome";
import { siteConfig } from "@/lib/siteConfig";

/** So nobody takes the demo for a real shop. */
export default function DemoBar() {
  const pathname = usePathname();
  if (!siteConfig.isDemo || hasOwnChrome(pathname)) return null;
  return <p className="bg-ink-deep px-4 py-2 text-center text-sm text-canvas">Demo store. Nothing is for sale and no money is taken.</p>;
}

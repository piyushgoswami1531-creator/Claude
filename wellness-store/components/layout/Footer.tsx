"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Logo from "@/components/layout/Logo";
import { hasOwnChrome } from "@/lib/chrome";
import { POLICIES } from "@/lib/policies";
import { siteConfig } from "@/lib/siteConfig";

export default function Footer() {
  if (hasOwnChrome(usePathname())) return null;
  const { business, contact, minimumAge } = siteConfig;

  return (
    <footer className="mt-16 border-t border-surface-strong bg-surface text-[15px] text-ink/80">
      <div className="container grid gap-8 py-12 sm:grid-cols-2 md:grid-cols-[1fr_auto_auto_auto] md:gap-16">
        <div>
          <Logo />
          <p className="mt-3">{siteConfig.tagline}. For adults aged {minimumAge} and over.</p>
        </div>
        <nav aria-label="Footer" className="flex flex-col">
          {siteConfig.nav.slice(1).map((n) => (
            <Link key={n.href} href={n.href} className="py-2 hover:text-ink-deep hover:underline">{n.label}</Link>
          ))}
        </nav>
        <nav aria-label="Policies" className="flex flex-col">
          {POLICIES.map((p) => (
            <Link key={p.slug} href={`/policies/${p.slug}`} className="py-2 hover:text-ink-deep hover:underline">{p.title}</Link>
          ))}
        </nav>
        <address className="space-y-1 not-italic leading-relaxed">
          <p className="text-ink-deep">{business.legalName}</p>
          <p>{business.address}</p>
          <p>{contact.email}</p>
        </address>
      </div>
      <p className="container border-t border-surface-strong py-6 text-sm" style={{ paddingBottom: "max(1.5rem, env(safe-area-inset-bottom))" }}>
        © {new Date().getFullYear()} {siteConfig.name}
      </p>
    </footer>
  );
}

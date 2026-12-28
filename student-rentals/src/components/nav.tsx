"use client";

import { HeartIcon, HouseIcon, MagnifyingGlassIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSaved } from "./saved-store";

const LINKS = [
  { href: "/", label: "Home", Icon: HouseIcon },
  { href: "/listings", label: "Find a place", Icon: MagnifyingGlassIcon },
  { href: "/saved", label: "Saved", Icon: HeartIcon },
];

export function NavLinks() {
  const path = usePathname();
  const saved = useSaved();
  return (
    <nav aria-label="Main" className="hidden gap-8 md:flex">
      {LINKS.slice(1).map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          aria-current={path === href ? "page" : undefined}
          className="flex min-h-11 items-center gap-1.5 font-medium text-muted transition-colors hover:text-ink aria-[current=page]:text-ink"
        >
          {label}
          {href === "/saved" && saved.length > 0 && <span className="tabular-nums">({saved.length})</span>}
        </Link>
      ))}
    </nav>
  );
}

/** App-style tabs on phones. The listing page shows its own contact bar instead. */
export function TabBar() {
  const path = usePathname();
  const saved = useSaved();
  if (/^\/listings\/.+/.test(path)) return null;
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden">
      <ul className="grid h-15 grid-cols-3">
        {LINKS.map(({ href, label, Icon }) => {
          const active = path === href;
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className="flex h-full flex-col items-center justify-center gap-0.5 text-xs font-medium text-muted aria-[current=page]:text-accent"
              >
                <Icon size={24} weight={active ? (href === "/listings" ? "bold" : "fill") : "regular"} aria-hidden />
                <span>{label}{href === "/saved" && saved.length > 0 ? ` (${saved.length})` : ""}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

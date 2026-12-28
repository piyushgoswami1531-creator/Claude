"use client";

import { WhatsappLogoIcon } from "@phosphor-icons/react";
import { usePathname } from "next/navigation";

export function FloatingChat({ href }: { href: string }) {
  if (/^\/listings\/.+/.test(usePathname())) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp"
      className="fixed right-4 bottom-[calc(var(--tabbar)+1rem)] z-30 grid size-14 place-items-center rounded-full bg-accent text-white shadow-[0_6px_20px_rgb(28_91_65/0.3)] transition duration-200 hover:bg-accent-deep active:scale-95 md:right-6 md:bottom-6"
    >
      <WhatsappLogoIcon size={30} aria-hidden />
    </a>
  );
}

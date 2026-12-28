"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/** Registers the shop's service worker. The admin registers its own (InstallHelper). */
export default function RegisterServiceWorker() {
  const isAdmin = usePathname().startsWith("/admin");
  useEffect(() => {
    if (!isAdmin && "serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => undefined);
    }
  }, [isAdmin]);
  return null;
}

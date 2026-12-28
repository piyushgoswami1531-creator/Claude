/** 18+ gate rules, shared by proxy.ts and the age page. */
export const AGE_COOKIE = "age_ok";
export const AGE_COOKIE_DAYS = 30;

/**
 * Pages anyone may open before confirming their age. They must not show
 * products. Everything NOT listed here is gated, so a new page is private
 * until someone deliberately opens it up.
 */
const OPEN_PAGES = ["/age", "/about", "/support", "/policies/terms", "/policies/privacy", "/policies/returns", "/policies/shipping"];

/** Called by the payment gateway, not by people. It checks a signature instead. */
const OPEN_ENDPOINTS = ["/api/payments/webhook"];

export const needsAgeCheck = (pathname: string) => {
  const isAdmin = pathname === "/admin" || pathname.startsWith("/admin/"); // has its own login
  return !isAdmin && !OPEN_PAGES.includes(pathname) && !OPEN_ENDPOINTS.includes(pathname);
};

/** Where to go after the gate. Only ever a path on this site, never another domain. */
export function safeNextPath(next: unknown): string {
  if (typeof next !== "string" || !next.startsWith("/")) return "/";
  try {
    const base = "http://internal.invalid";
    const url = new URL(next, base);
    if (url.origin !== base || url.pathname.startsWith("//") || url.pathname === "/age") return "/";
    return url.pathname + url.search;
  } catch {
    return "/";
  }
}

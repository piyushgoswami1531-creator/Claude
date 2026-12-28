/** The admin app doesn't show the shop's header and footer. */
export const hasOwnChrome = (pathname: string) => pathname === "/admin" || pathname.startsWith("/admin/");

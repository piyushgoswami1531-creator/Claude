/** The admin app and the age page don't show the shop's header and footer. */
export const hasOwnChrome = (pathname: string) => pathname === "/admin" || pathname.startsWith("/admin/") || pathname === "/age";

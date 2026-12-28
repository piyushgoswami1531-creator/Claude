import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured, supabaseAnonKey, supabaseUrl } from "@/lib/supabase/env";

/** Customer pages that need a login. */
const LOGIN_PAGES = ["/checkout", "/orders", "/pay"];

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (pathname === "/admin" || pathname.startsWith("/admin/")) return withSession(request, "/admin/login");

  if (LOGIN_PAGES.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return withSession(request, "/login", pathname + search);
  return NextResponse.next();
}

/**
 * Keeps the login fresh and sends logged-out visitors to the login page.
 * Pages and actions check again who the user is (requireAdmin, requireCustomer).
 */
async function withSession(request: NextRequest, loginPath: string, next?: string) {
  if (!isSupabaseConfigured) return NextResponse.next();

  let response = NextResponse.next({ request });
  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (toSet, headers) => {
        toSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        toSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers ?? {}).forEach(([k, v]) => response.headers.set(k, v));
      },
    },
  });

  const { data: { user } } = await supabase.auth.getUser();

  if (!user && request.nextUrl.pathname !== loginPath) {
    const url = request.nextUrl.clone();
    url.pathname = loginPath;
    url.search = "";
    if (next) url.searchParams.set("next", next);
    return NextResponse.redirect(url);
  }
  return response;
}

export const config = {
  // Only pages that need a login. The rest is cached and served without running this.
  matcher: [
    "/checkout/:path*",
    "/orders/:path*",
    "/pay/:path*",
    "/admin",
    "/admin/((?!icons/|sw\\.js$|offline\\.html$|manifest\\.webmanifest$).*)",
  ],
};

import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { AGE_COOKIE, needsAgeCheck } from "@/lib/age";
import { isSupabaseConfigured, supabaseAnonKey, supabaseUrl } from "@/lib/supabase/env";
import { orderOnWhatsApp } from "@/lib/whatsapp";

/** Customer pages that need a login. */
const LOGIN_PAGES = ["/checkout", "/orders", "/pay"];

const CHECKOUT_PAGES = ["/cart", "/checkout", "/pay"];

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (pathname === "/admin" || pathname.startsWith("/admin/")) return withSession(request, "/admin/login");

  // 18+ gate. Checked here on the server, so product pages are never sent to
  // someone who hasn't confirmed, even with JavaScript off.
  if (needsAgeCheck(pathname) && request.cookies.get(AGE_COOKIE)?.value !== "1") {
    const url = request.nextUrl.clone();
    url.pathname = "/age";
    url.search = "";
    if (pathname !== "/") url.searchParams.set("next", pathname + search);
    const response = NextResponse.redirect(url);
    response.headers.set("Cache-Control", "no-store");
    return response;
  }

  // Customers order by message, so the cart and checkout are closed.
  if (orderOnWhatsApp && CHECKOUT_PAGES.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return NextResponse.redirect(new URL("/shop", request.url));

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
  // Everything except static files and the files a phone needs to install the
  // apps. Listed one by one: a broad "skip anything with a dot" rule could let
  // someone reach a product page around the age gate.
  matcher: [
    "/",
    "/((?!_next/static/|_next/image|placeholders/|icons/|admin/icons/|admin/sw\\.js$|admin/offline\\.html$|admin/manifest\\.webmanifest$|sw\\.js$|offline\\.html$|manifest\\.webmanifest$|robots\\.txt$|sitemap\\.xml$|favicon\\.ico$).*)",
  ],
};

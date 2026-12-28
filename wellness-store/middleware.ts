import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { AGE_COOKIE, needsAgeCheck } from "@/lib/age";
import { isSupabaseConfigured, supabaseAnonKey, supabaseUrl } from "@/lib/supabase/env";

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (pathname === "/admin" || pathname.startsWith("/admin/")) return adminSession(request);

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
  return NextResponse.next();
}

/**
 * Keeps the admin's session fresh and sends logged-out visitors to the login page.
 * Whether the user is actually the shop owner is checked in app/admin (requireAdmin).
 */
async function adminSession(request: NextRequest) {
  const isLogin = request.nextUrl.pathname === "/admin/login";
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

  if (!user && !isLogin) {
    const url = request.nextUrl.clone();
    url.pathname = "/admin/login";
    url.search = "";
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

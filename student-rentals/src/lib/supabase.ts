import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { supabaseKey, supabaseUrl } from "./env";

export const PUBLIC_TAG = "public-data";

/** Session cookies are never readable by page scripts: all Supabase calls happen on the server. */
export const cookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production" && !process.env.NEXT_PUBLIC_SITE_URL?.startsWith("http://"),
};

/** Signed-out client for public pages. Reads are cached and cleared by the admin actions. */
export function publicClient({ cached = true } = {}) {
  return createClient(supabaseUrl(), supabaseKey(), {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: {
      fetch: (url, init) =>
        fetch(url, cached ? { ...init, next: { revalidate: 300, tags: [PUBLIC_TAG] } } : { ...init, cache: "no-store" }),
    },
  });
}

/** Client that acts as whoever is signed in. */
export async function sessionClient() {
  const jar = await cookies();
  return createServerClient(supabaseUrl(), supabaseKey(), {
    cookieOptions,
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => jar.set(name, value, options));
        } catch {
          // Server Components cannot set cookies. proxy.ts refreshes the session instead.
        }
      },
    },
  });
}

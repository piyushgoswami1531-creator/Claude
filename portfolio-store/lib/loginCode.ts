import "server-only";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSessionClient } from "@/lib/supabase/server";

export type AuthResult = { ok: true } | { ok: false; message: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Emails a 6-digit login code. `allow` can refuse an address before anything is sent. */
export async function sendCode(rawEmail: unknown, allow?: (email: string) => Promise<string | null>): Promise<AuthResult> {
  if (!isSupabaseConfigured) return { ok: false, message: "Login isn't connected yet." };
  const email = String(rawEmail ?? "").trim().toLowerCase();
  if (email.length > 254 || !EMAIL_RE.test(email)) return { ok: false, message: "Please type a full email address." };
  const refusal = await allow?.(email);
  if (refusal) return { ok: false, message: refusal };

  const { error } = await (await createSessionClient()).auth.signInWithOtp({ email, options: { shouldCreateUser: true } });
  if (error) {
    const wait = /rate|seconds|security purposes/i.test(error.message);
    return { ok: false, message: wait ? "Please wait a minute before asking for another code." : "Couldn't send the code. Please try again." };
  }
  return { ok: true };
}

export async function verifyCode(rawEmail: unknown, rawCode: unknown): Promise<AuthResult> {
  const email = String(rawEmail ?? "").trim().toLowerCase();
  const token = String(rawCode ?? "").replace(/\D/g, "");
  if (token.length < 6) return { ok: false, message: "The code has 6 digits. Please check your email." };
  const { error } = await (await createSessionClient()).auth.verifyOtp({ email, token, type: "email" });
  return error ? { ok: false, message: "That code didn't work. It may have expired, so ask for a new one." } : { ok: true };
}

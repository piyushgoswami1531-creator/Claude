"use server";

import { redirect } from "next/navigation";
import { isAllowedAdminEmail } from "@/lib/admin";
import { sendCode, verifyCode, type AuthResult } from "@/lib/loginCode";
import { createSessionClient } from "@/lib/supabase/server";

export async function sendLoginCode(email: string): Promise<AuthResult> {
  // Only the owner's email can even receive a code.
  return sendCode(email, async (e) => ((await isAllowedAdminEmail(e)) ? null : "This email can't manage the shop. Please use the owner's email."));
}

export async function verifyLoginCode(email: string, code: string): Promise<AuthResult> {
  const res = await verifyCode(email, code);
  if (!res.ok) return res;
  redirect("/admin");
}

export async function logout() {
  await (await createSessionClient()).auth.signOut({ scope: "local" });
  redirect("/admin/login");
}

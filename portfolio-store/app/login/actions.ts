"use server";

import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { safeNextPath } from "@/lib/nextPath";
import { sendCode, verifyCode, type AuthResult } from "@/lib/loginCode";
import { isDemoLoginEnabled } from "@/lib/demo";
import { createServiceClient, createSessionClient } from "@/lib/supabase/server";

export async function sendCustomerCode(email: string): Promise<AuthResult> {
  return sendCode(email);
}

export async function verifyCustomerCode(next: string, email: string, code: string): Promise<AuthResult> {
  const res = await verifyCode(email, code);
  if (!res.ok) return res;
  redirect(safeNextPath(next));
}

export async function logoutCustomer() {
  await (await createSessionClient()).auth.signOut({ scope: "local" });
  redirect("/");
}

/** One tap in, for people trying the demo. Every visitor gets their own account, so nobody sees another's orders. */
export async function demoLogin(next: string) {
  if (!isDemoLoginEnabled()) redirect("/login");
  const email = `visitor-${randomBytes(6).toString("hex")}@demo.invalid`; // can never receive mail
  const { data, error } = await createServiceClient().auth.admin.generateLink({ type: "magiclink", email });
  if (error) throw new Error(`Demo login failed: ${error.message}`);
  const { error: loginError } = await (await createSessionClient()).auth.verifyOtp({ type: "email", token_hash: data.properties.hashed_token });
  if (loginError) throw new Error(`Demo login failed: ${loginError.message}`);
  redirect(safeNextPath(next));
}

"use server";

import { redirect } from "next/navigation";
import { safeNextPath } from "@/lib/age";
import { sendCode, verifyCode, type AuthResult } from "@/lib/loginCode";
import { createSessionClient } from "@/lib/supabase/server";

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

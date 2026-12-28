import "server-only";
import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSessionClient } from "@/lib/supabase/server";

/** The logged-in customer, verified with the login server, or null. */
export async function getCustomer() {
  if (!isSupabaseConfigured) return null;
  const supabase = await createSessionClient();
  const { data: { user } } = await supabase.auth.getUser();
  return user?.email ? { supabase, id: user.id, email: user.email } : null;
}

export async function requireCustomer(next: string) {
  const customer = await getCustomer();
  if (!customer) redirect(`/login?next=${encodeURIComponent(next)}`);
  return customer;
}

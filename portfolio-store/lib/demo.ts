import "server-only";
import { isSupabaseConfigured } from "@/lib/supabase/env";

/** Never on a shop that takes real money. */
export const isDemoLoginEnabled = () =>
  isSupabaseConfigured && process.env.DEMO_LOGIN === "true" && process.env.PAYMENTS_PROVIDER === "test" && Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);

"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireCustomer } from "@/lib/customer";
import { CATALOG_TAG } from "@/lib/queries";
import { createServiceClient } from "@/lib/supabase/server";

export type DeleteState = { message: string } | null;

export async function deleteAccount(_prev: DeleteState, form: FormData): Promise<DeleteState> {
  const customer = await requireCustomer("/orders/delete-account");
  if (form.get("confirm") !== "yes") return { message: "Please tick the box to confirm." };

  const { data, error } = await createServiceClient().rpc("delete_customer_account", { p_user_id: customer.id });
  if (error) {
    console.error("Deleting an account failed:", error.message);
    return { message: "Couldn't delete your account. Nothing was changed. Please try again." };
  }
  if (data === "open_orders") return { message: "You have an order or refund that isn't finished. You can delete your account once it is, or contact support." };
  if (data === "is_owner") return { message: "This account manages the shop, so it can't be deleted here." };

  updateTag(CATALOG_TAG); // an unpaid order may have given stock back
  await customer.supabase.auth.signOut({ scope: "local" }); // clears the login cookies
  redirect("/login?deleted=1");
}

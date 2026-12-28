"use client";

import { useActionState } from "react";
import { deleteAccount } from "@/app/orders/delete-account/actions";
import { buttonClass } from "@/components/ui/Button";

export default function DeleteAccountForm() {
  const [state, action, pending] = useActionState(deleteAccount, null);
  return (
    <form action={action} className="mt-8">
      <label className="flex gap-3 text-base">
        <input type="checkbox" name="confirm" value="yes" required className="h-5 w-5 shrink-0 accent-primary" /> Yes, delete my account for good.
      </label>
      {state && <p role="alert" className="mt-4 rounded-2xl border border-primary bg-surface p-4 text-base text-ink-deep">{state.message}</p>}
      <button disabled={pending} className={buttonClass("primary", "mt-5 min-h-[56px] disabled:opacity-60")}>{pending ? "Please wait…" : "Delete account"}</button>
    </form>
  );
}

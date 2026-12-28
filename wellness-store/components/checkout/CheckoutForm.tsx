"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { placeOrder } from "@/app/checkout/actions";
import { buttonClass } from "@/components/ui/Button";
import { STATES, type AddressInput } from "@/lib/address";

type Props = {
  checkoutKey: string;
  totalPaise: number;
  totalLabel: string;
  addresses: (AddressInput & { id: string })[];
  minimumAge: number;
  children: React.ReactNode; // order summary
};

const field = "h-[52px] w-full rounded-2xl border border-surface-strong bg-surface px-4 text-base text-ink-deep focus:border-accent";

export default function CheckoutForm({ checkoutKey, totalPaise, totalLabel, addresses, minimumAge, children }: Props) {
  const router = useRouter();
  const [addressId, setAddressId] = useState(addresses[0]?.id ?? "new");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  // Not a form action, because those clear what was typed when there's a mistake.
  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setError("");
    start(async () => {
      const res = await placeOrder(checkoutKey, totalPaise, form); // redirects when it works
      if (res) {
        setError(res.message);
        router.refresh(); // show current prices and stock
      }
    });
  };

  return (
    <form onSubmit={submit} className="mt-8 grid gap-10 md:grid-cols-[1fr_20rem] md:gap-14">
      <div>
        <h2 className="text-2xl">Delivery address</h2>
        {addresses.length > 0 && (
          <div className="mt-4 space-y-3">
            {addresses.map((a) => (
              <label key={a.id} className="flex cursor-pointer gap-3 rounded-2xl border border-surface-strong p-4 has-[:checked]:border-primary has-[:checked]:bg-surface">
                <input type="radio" name="address_id" value={a.id} checked={addressId === a.id} onChange={() => setAddressId(a.id)} className="mt-1 h-5 w-5 accent-primary" />
                <span className="text-[15px] leading-relaxed">
                  <span className="block font-medium text-ink-deep">{a.name}</span>
                  {[a.line1, a.line2, a.city, `${a.state} ${a.pincode}`].filter(Boolean).join(", ")}
                </span>
              </label>
            ))}
            <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-surface-strong p-4 has-[:checked]:border-primary has-[:checked]:bg-surface">
              <input type="radio" name="address_id" value="new" checked={addressId === "new"} onChange={() => setAddressId("new")} className="h-5 w-5 accent-primary" />
              <span className="font-medium text-ink-deep">Use a new address</span>
            </label>
          </div>
        )}

        {addressId === "new" && (
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Field label="Name" name="name" autoComplete="name" required minLength={2} maxLength={80} />
            <Field label="Mobile number" name="phone" type="tel" autoComplete="tel" required maxLength={20} />
            <Field label="House number and street" name="line1" autoComplete="address-line1" required minLength={3} maxLength={120} wide />
            <Field label="Area or landmark (optional)" name="line2" autoComplete="address-line2" maxLength={120} wide />
            <Field label="City" name="city" autoComplete="address-level2" required minLength={2} maxLength={60} />
            <Field label="PIN code" name="pincode" inputMode="numeric" autoComplete="postal-code" required maxLength={7} />
            <label className="block sm:col-span-2">
              <span className="mb-1.5 block text-[15px] font-medium text-ink-deep">State</span>
              <select name="state" autoComplete="address-level1" required defaultValue="" className={field}>
                <option value="" disabled>Choose a state</option>
                {STATES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </label>
            <label className="flex items-center gap-3 text-base sm:col-span-2">
              <input type="checkbox" name="save_address" value="yes" className="h-5 w-5 accent-primary" /> Save this address for next time
            </label>
          </div>
        )}
      </div>

      <div className="md:sticky md:top-28 md:self-start">
        <h2 className="mb-4 text-2xl">Your order</h2>
        {children}
        <label className="mt-6 flex gap-3 text-base leading-snug">
          <input type="checkbox" name="adult" value="yes" required className="h-5 w-5 shrink-0 accent-primary" />
          I confirm that I am {minimumAge} or older.
        </label>
        {error && <p role="alert" className="mt-4 rounded-2xl border border-primary bg-surface p-4 text-base text-ink-deep">{error}</p>}
        <button type="submit" disabled={pending} className={buttonClass("primary", "mt-5 min-h-[56px] w-full text-lg disabled:opacity-60")}>
          {pending ? "Please wait…" : `Pay ${totalLabel}`}
        </button>
        <p className="mt-3 text-sm text-ink/75">
          By paying you agree to the <a href="/policies/terms" target="_blank" className="underline underline-offset-2">terms of sale</a> and <a href="/policies/returns" target="_blank" className="underline underline-offset-2">returns policy</a>. See how we use your data in the <a href="/policies/privacy" target="_blank" className="underline underline-offset-2">privacy policy</a>.
        </p>
      </div>
    </form>
  );
}

function Field({ label, wide, ...input }: { label: string; wide?: boolean } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={`block ${wide ? "sm:col-span-2" : ""}`}>
      <span className="mb-1.5 block text-[15px] font-medium text-ink-deep">{label}</span>
      <input {...input} className={field} />
    </label>
  );
}

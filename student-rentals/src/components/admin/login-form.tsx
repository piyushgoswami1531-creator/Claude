"use client";

import { useActionState, useState } from "react";
import { login } from "@/app/admin/actions";

export function LoginForm() {
  const [error, action, pending] = useActionState(login, null);
  const [email, setEmail] = useState("");
  return (
    <form action={action} className="mt-8 grid gap-5">
      <div>
        <label htmlFor="email" className="label">Email</label>
        <input id="email" name="email" type="email" autoComplete="username" required className="field" value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <div>
        <label htmlFor="password" className="label">Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className="field" aria-invalid={!!error} aria-describedby="login-error" />
        <p id="login-error" role="alert" className="error empty:hidden">{error}</p>
      </div>
      <button className="btn btn-primary" disabled={pending}>{pending ? "Signing in" : "Sign in"}</button>
    </form>
  );
}

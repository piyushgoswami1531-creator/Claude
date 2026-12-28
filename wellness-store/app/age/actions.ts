"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AGE_COOKIE, AGE_COOKIE_DAYS, safeNextPath } from "@/lib/age";

export async function confirmAge(form: FormData) {
  (await cookies()).set(AGE_COOKIE, "1", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: AGE_COOKIE_DAYS * 24 * 60 * 60,
  });
  redirect(safeNextPath(form.get("next")));
}

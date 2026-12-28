import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { needsAgeCheck } from "../lib/age";
import { orderEmail, type EmailKind, type EmailOrder } from "../lib/emailText";
import { POLICIES } from "../lib/policies";
import { seedProducts } from "../lib/data/seedData";

const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(join(dir, f.name)) : [join(dir, f.name)]));

test("every action in the admin app checks for the owner first", () => {
  // Anyone can call a server action directly, whatever page it is on.
  const open = ["sendLoginCode", "verifyLoginCode", "logout"]; // needed to log in and out
  let checked = 0;
  for (const file of files("app/admin/_actions")) {
    for (const [, name, body] of readFileSync(file, "utf8").matchAll(/^export async function (\w+)([\s\S]*?)^}/gm)) {
      if (open.includes(name)) continue;
      assert.match(body, /await requireAdmin\(\)/, `${file}: ${name}`);
      checked++;
    }
  }
  assert.ok(checked >= 9, `only found ${checked}`);
});

test("every admin page checks for the owner", () => {
  for (const file of files("app/admin/(app)").filter((f) => f.endsWith("page.tsx") || f.endsWith("layout.tsx"))) {
    assert.match(readFileSync(file, "utf8"), /await requireAdmin\(\)/, file);
  }
});

test("secrets are never read in code that runs in the browser", () => {
  for (const file of [...files("components"), ...files("app"), ...files("lib")].filter((f) => /\.tsx?$/.test(f))) {
    const code = readFileSync(file, "utf8");
    if (/^"use client"/.test(code)) assert.doesNotMatch(code, /createServiceClient|process\.env\.(?!NEXT_PUBLIC_|NODE_ENV)/, file);
  }
});

test("emails never say what was bought or what the shop sells", () => {
  const order: EmailOrder = {
    id: "o1", number: "AB12", email: "a@x.com", status: "shipped", is_test: false, total_paise: 72800, courier: "Post", tracking_number: "T1",
    tracking_url: "https://t.example/T1", cancel_reason: "The massager was damaged", order_items: [{ quantity: 2 }], refunds: [{ id: "r1", amount_paise: 100 }],
  };
  const words = /massag|lubric|condom|adult|intima|sex|wellness|18\+/i;
  for (const kind of ["paid", "shipped", "cancelled", "refunded", "owner_new_order"] as EmailKind[]) {
    const m = orderEmail({ kind, ref: "r1" }, order)!;
    assert.doesNotMatch(m.subject + m.text, words, kind);
    for (const p of seedProducts) assert.ok(!m.text.includes(p.name), kind);
  }
  assert.equal(orderEmail({ kind: "shipped", ref: "" }, { ...order, status: "packed" }), null); // "sent" was undone
});

test("policies can be read before the age check, and name no products", () => {
  for (const p of POLICIES) {
    assert.equal(needsAgeCheck(`/policies/${p.slug}`), false, p.slug);
    assert.doesNotMatch(JSON.stringify(p), /massag|lubric|condom/i, p.slug);
  }
});

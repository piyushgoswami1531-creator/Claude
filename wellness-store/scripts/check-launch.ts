/** Lists what still has to be done before real customers can use the shop: npm run check:launch */
import { existsSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

async function main() {
  // Loaded after the environment, because the site address comes from it.
  const { siteConfig } = await import("../lib/siteConfig");
  const { POLICIES } = await import("../lib/policies");
  const env = process.env;
  const problems: string[] = [];
  const need = (ok: unknown, text: string) => { if (!ok) problems.push(text); };

  // siteConfig values also appear inside the policies, so list each text once.
  const brackets = (value: unknown) => [...new Set(JSON.stringify(value).match(/\[[A-Z+][^\]"]*\]|\[[a-z][^\]"]*\]/g) ?? [])];
  const inConfig = brackets(siteConfig);
  for (const b of inConfig) problems.push(`lib/siteConfig.ts: fill in ${b}`);
  for (const p of POLICIES) for (const b of brackets(p)) if (!inConfig.includes(b)) problems.push(`lib/policies.ts, ${p.title}: decide ${b}`);
  need(!siteConfig.contact.phoneTel.includes("0000000000"), "lib/siteConfig.ts: set contact.phoneTel");
  need(siteConfig.policiesReviewed, "Have a lawyer check lib/policies.ts, then set policiesReviewed to true");
  need(siteConfig.name !== "Quiet Goods", 'Choose the real shop name and check it for trademarks ("Quiet Goods" is a working name)');

  need(siteConfig.url.startsWith("https://"), "NEXT_PUBLIC_SITE_URL must be the live https:// address");
  if (siteConfig.ordering === "whatsapp") {
    const { whatsAppNumber } = await import("../lib/whatsapp");
    need(whatsAppNumber, "NEXT_PUBLIC_WHATSAPP_NUMBER is missing or isn't a phone number, so nobody can order");
  } else {
  need(env.PAYMENTS_PROVIDER, "PAYMENTS_PROVIDER is empty, so checkout is off");
  need(env.PAYMENTS_PROVIDER !== "test", "PAYMENTS_PROVIDER is \"test\": anyone could order without paying");
  need(env.SMTP_HOST && env.EMAIL_FROM, "SMTP_HOST and EMAIL_FROM are needed to send order emails");
  }

  if (env.NEXT_PUBLIC_SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY) {
    const db = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
    const [products, tests, admins, stuck] = await Promise.all([
      db.from("products").select("name, material, country_of_origin, maker, product_images (storage_path)"),
      db.from("orders").select("id", { count: "exact", head: true }).eq("is_test", true),
      db.from("admins").select("email"),
      db.from("email_outbox").select("id", { count: "exact", head: true }).is("sent_at", null),
    ]);
    const error = products.error ?? tests.error ?? admins.error ?? stuck.error;
    if (error) problems.push(`Couldn't read the database (are all migrations run?): ${error.message || "unknown error"}`);
    else {
      const list = products.data!;
      const demo = list.filter((p) => p.product_images.some((i) => i.storage_path === null)).length;
      const incomplete = list.filter((p) => [p.material, p.country_of_origin, p.maker].some((v) => !v || v.startsWith("["))).length;
      need(!demo, `${demo} products still use demo pictures`);
      need(!incomplete, `${incomplete} products are missing material, country of origin or maker`);
      need(!tests.count, `${tests.count} test orders are still in the database`);
      need(admins.data!.length, "No owner in the admins table");
      need(!stuck.count, `${stuck.count} emails haven't been sent`);
    }
  } else problems.push("Supabase isn't connected");

  if (problems.length) {
    console.log(`Not ready to launch. ${problems.length} things left:\n`);
    problems.forEach((p) => console.log(`  - ${p}`));
  } else console.log("No open items found.");
  console.log("\nThis can't check approvals: payment gateway, courier, hosting provider, lawyer and accountant.");
  process.exit(problems.length ? 1 : 0);
}
main();

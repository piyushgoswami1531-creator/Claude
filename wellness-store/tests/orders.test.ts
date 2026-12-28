/** Runs the real migrations in an in-memory Postgres and checks the stock and payment rules. */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { before, beforeEach, test } from "node:test";
import { PGlite } from "@electric-sql/pglite";

const db = new PGlite();
const ALICE = randomUUID(), BOB = randomUUID(), OWNER = randomUUID();
const ADDRESS = JSON.stringify({ name: "Test" });
let lube: string, wand: string;

before(async () => {
  // The parts of Supabase the migrations rely on, including its habit of
  // granting everyone access to new tables and functions.
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth; create schema storage;
    create table auth.users (id uuid primary key, email text);
    create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('app.jwt', true), ''), '{}')::jsonb $$;
    create function auth.uid() returns uuid language sql stable as $$ select (auth.jwt() ->> 'sub')::uuid $$;
    create table storage.buckets (id text primary key, name text, public bool, file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects (id int, bucket_id text);
    alter table storage.objects enable row level security;
    grant usage on schema public, auth to anon, authenticated, service_role;
    alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
    alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;`);
  const dir = "supabase/migrations/";
  for (let run = 0; run < 2; run++) for (const f of readdirSync(dir).sort()) await db.exec(readFileSync(dir + f, "utf8"));
  await db.exec(`
    insert into auth.users values ('${ALICE}', 'alice@x.com'), ('${BOB}', 'bob@x.com'), ('${OWNER}', 'owner@x.com');
    insert into admins values ('owner@x.com');
    insert into categories (name, slug) values ('C', 'c');
    insert into products (category_id, name, slug, price, sale_price) select id, 'Lube', 'lube', 500, 399.50 from categories;
    insert into products (category_id, name, slug, price) select id, 'Wand', 'wand', 3000 from categories;`);
});

beforeEach(async () => {
  await db.exec(`truncate payment_events, payments, orders, order_items cascade; delete from product_variants;
    update products set in_stock = true;
    insert into product_variants (product_id, size, stock) select id, '50 ml', 5 from products where slug = 'lube';
    insert into product_variants (product_id, price, stock) select id, 2500, 1 from products where slug = 'wand';`);
  lube = (await one("select v.id from product_variants v join products p on p.id = product_id where slug = 'lube'")).id;
  wand = (await one("select v.id from product_variants v join products p on p.id = product_id where slug = 'wand'")).id;
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const one = async (sql: string, args: unknown[] = []) => (await db.query<any>(sql, args)).rows[0];
const stock = async (id: string) => (await one("select stock from product_variants where id = $1", [id])).stock;
const status = async (id: string) => (await one("select status from orders where id = $1", [id])).status;

async function place(user: string, items: [string, number][], total: number, key: string = randomUUID()) {
  const json = JSON.stringify(items.map(([variant_id, quantity]) => ({ variant_id, quantity })));
  return one("select * from place_order($1, 'a@x.com', $2, $3, $4, $5, 7900, 99900, true)", [user, key, json, ADDRESS, total]);
}
async function attempt(orderId: string, amount: number) {
  const ref = randomUUID();
  await db.query("insert into payments (order_id, provider, provider_order_id, amount_paise) values ($1, 'test', $2, $3)", [orderId, ref, amount]);
  return ref;
}
const event = async (ref: string, ok: boolean, amount: number, id: string = randomUUID(), currency = "INR") =>
  (await one("select record_payment_event('test', $1, $2, 'pay_1', $3, $4, $5) r", [id, ref, ok, amount, currency])).r;

/** Runs a query the way a visitor's browser could, through Supabase's API. */
async function as(role: string, user: string | null, sql: string) {
  const email = user === OWNER ? "owner@x.com" : "a@x.com";
  await db.exec(`set role ${role}; set app.jwt = '${user ? JSON.stringify({ sub: user, email }) : ""}'`);
  try {
    return (await db.query(sql)).rows;
  } finally {
    await db.exec("reset role; reset app.jwt");
  }
}

const LUBE_1 = 39950 + 7900;

test("an order takes stock and uses database prices", async () => {
  const o = await place(ALICE, [[lube, 2], [wand, 1]], 2 * 39950 + 250000); // free shipping
  assert.deepEqual([o.status, o.subtotal_paise, o.shipping_paise, await stock(lube), await stock(wand)], ["pending_payment", 329900, 0, 3, 0]);
});

test("a wrong total, too much stock or a bad cart changes nothing", async () => {
  await assert.rejects(place(ALICE, [[lube, 1]], 100), /price_changed/);
  await assert.rejects(place(ALICE, [[wand, 2]], 500000), /out_of_stock/);
  await assert.rejects(place(ALICE, [[randomUUID(), 1]], 100), /out_of_stock/);
  for (const bad of [[], [[lube, 0]], [[lube, -1]], [[lube, 11]], [["x", 1]], [[lube, 1], [lube, 1]]]) {
    await assert.rejects(place(ALICE, bad as [string, number][], 100), /bad_cart/);
  }
  await db.exec("update products set in_stock = false");
  await assert.rejects(place(ALICE, [[lube, 1]], LUBE_1), /out_of_stock/);
  assert.deepEqual([await stock(lube), await stock(wand), (await one("select count(*)::int n from orders")).n], [5, 1, 0]);
});

test("a double tap makes one order", async () => {
  const key = randomUUID();
  const a = await place(ALICE, [[lube, 1]], LUBE_1, key), b = await place(ALICE, [[lube, 1]], LUBE_1, key);
  assert.equal(a.id, b.id);
  assert.equal(await stock(lube), 4);
});

test("a new order replaces the customer's unpaid one, even for the last item", async () => {
  const a = await place(ALICE, [[wand, 1]], 250000), b = await place(ALICE, [[wand, 1]], 250000);
  assert.deepEqual([await status(a.id), await status(b.id), await stock(wand)], ["cancelled", "pending_payment", 0]);
  await assert.rejects(place(BOB, [[wand, 1]], 250000), /out_of_stock/);
});

test("paying works once, and repeats are harmless", async () => {
  const o = await place(ALICE, [[lube, 1]], LUBE_1), ref = await attempt(o.id, LUBE_1), id = randomUUID();
  assert.equal(await event(ref, true, LUBE_1, id), "paid");
  assert.equal(await event(ref, true, LUBE_1, id), "duplicate");
  assert.equal(await event(ref, false, LUBE_1), "ignored"); // late failure
  assert.equal(await status(o.id), "paid");
  assert.equal(await stock(lube), 4);
});

test("a failed payment can be retried", async () => {
  const o = await place(ALICE, [[lube, 1]], LUBE_1);
  assert.equal(await event(await attempt(o.id, LUBE_1), false, LUBE_1), "failed");
  assert.equal(await status(o.id), "pending_payment");
  assert.equal(await event(await attempt(o.id, LUBE_1), true, LUBE_1), "paid");
});

test("a wrong amount, currency or unknown payment never marks an order paid", async () => {
  const o = await place(ALICE, [[lube, 1]], LUBE_1);
  assert.equal(await event(await attempt(o.id, LUBE_1), true, 100), "amount_mismatch");
  assert.equal(await event(await attempt(o.id, LUBE_1), true, LUBE_1, randomUUID(), "USD"), "amount_mismatch");
  assert.equal(await event("nope", true, LUBE_1), "unknown_payment");
  assert.equal(await status(o.id), "pending_payment");
});

test("paying twice flags the second payment for refund", async () => {
  const o = await place(ALICE, [[lube, 1]], LUBE_1), a = await attempt(o.id, LUBE_1), b = await attempt(o.id, LUBE_1);
  assert.equal(await event(a, true, LUBE_1), "paid");
  assert.equal(await event(b, true, LUBE_1), "refund_due");
  assert.equal((await one("select needs_refund from payments where provider_order_id = $1", [b])).needs_refund, true);
});

test("unpaid orders expire once and give stock back", async () => {
  const o = await place(ALICE, [[lube, 2]], 2 * 39950 + 7900);
  await db.exec("update orders set expires_at = now() - interval '1 minute'");
  assert.equal((await one("select release_expired_orders() n")).n, 1);
  assert.equal((await one("select release_expired_orders() n")).n, 0);
  assert.deepEqual([await status(o.id), await stock(lube)], ["expired", 5]);
});

test("a late payment is honoured if stock remains, otherwise refunded", async () => {
  const pay = async () => {
    const o = await place(ALICE, [[wand, 1]], 250000), ref = await attempt(o.id, 250000);
    await db.query("select close_unpaid_order($1, 'expired')", [o.id]);
    return { o, ref };
  };
  const first = await pay();
  assert.equal(await event(first.ref, true, 250000), "paid");
  assert.deepEqual([await status(first.o.id), await stock(wand)], ["paid", 0]);
  await db.query("update product_variants set stock = 1 where id = $1", [wand]);
  const second = await pay();
  await place(BOB, [[wand, 1]], 250000);
  assert.equal(await event(second.ref, true, 250000), "refund_due");
  assert.deepEqual([await status(second.o.id), await stock(wand)], ["expired", 0]);
});

test("customers can only cancel their own unpaid orders", async () => {
  const o = await place(ALICE, [[lube, 1]], LUBE_1);
  const cancel = async (u: string) => (await one("select cancel_unpaid_order($1, $2) r", [u, o.id])).r;
  assert.deepEqual([await cancel(BOB), await cancel(ALICE), await cancel(ALICE), await stock(lube)], [false, true, false, 5]);
});

test("the browser can read only its own orders, and change nothing", async () => {
  const o = await place(ALICE, [[lube, 1]], LUBE_1);
  await attempt(o.id, LUBE_1);
  assert.equal((await as("authenticated", ALICE, "select * from orders")).length, 1);
  assert.equal((await as("authenticated", ALICE, "select * from order_items")).length, 1);
  for (const t of ["orders", "order_items", "payments", "payment_events"]) {
    assert.equal((await as("authenticated", BOB, `select * from ${t}`)).length, 0, t);
    assert.equal((await as("anon", null, `select * from ${t}`)).length, 0, t);
  }
  assert.equal((await as("authenticated", ALICE, "select * from payments")).length, 0);
  await as("authenticated", ALICE, "update orders set status = 'paid'");
  await as("authenticated", ALICE, "update product_variants set stock = 99");
  assert.deepEqual([await status(o.id), await stock(lube)], ["pending_payment", 4]);
  for (const call of ["release_expired_orders()", `close_unpaid_order('${o.id}', 'cancelled')`, `cancel_unpaid_order('${ALICE}', '${o.id}')`,
    "record_payment_event('test', 'e', 'x', 'p', true, 1, 'INR')", `place_order('${ALICE}', 'a', gen_random_uuid(), '[]', '{}', 1, 1, 1, true)`]) {
    for (const role of ["anon", "authenticated"]) await assert.rejects(as(role, ALICE, `select ${call}`), /permission denied/, call);
  }
});

test("addresses are private to their owner", async () => {
  const insert = (owner: string) => `insert into addresses (user_id, name, phone, line1, city, state, pincode) values ('${owner}', 'Al', '9876543210', 'Road 1', 'Pune', 'Maharashtra', '411001')`;
  await as("authenticated", ALICE, insert(ALICE));
  await assert.rejects(as("authenticated", BOB, insert(ALICE)), /row-level security/);
  assert.equal((await as("authenticated", BOB, "select * from addresses")).length, 0);
});

test("saving a product keeps sales made while the form was open", async () => {
  const pid = (await one("select id from products where slug = 'lube'")).id;
  const save = (v: object[]) => as("authenticated", OWNER, `select save_product_variants('${pid}', '${JSON.stringify(v)}')`);
  await place(ALICE, [[lube, 2]], 2 * 39950 + 7900); // form opened at 5, now 3
  await save([{ size: "50 ml", stock: 5, was: 5 }, { size: "100 ml", price: 700, stock: 8, was: 0 }]);
  assert.equal(await stock(lube), 3);
  await save([{ size: "50 ml", stock: 13, was: 3 }]);
  assert.equal(await stock(lube), 13);
  assert.equal((await one("select count(*)::int n from product_variants where product_id = $1", [pid])).n, 1);
  await assert.rejects(as("authenticated", ALICE, `select save_product_variants('${pid}', '[]')`), /not allowed/);
});

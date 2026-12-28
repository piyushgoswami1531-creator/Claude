# Corner Shelf

An online store you can install on a phone: catalogue, cart, checkout, orders, and an admin app to run it. It's a demo, so the products are made up and no money is taken.

**Stack:** Next.js 16 (App Router, TypeScript), Postgres on Supabase, Tailwind CSS

![Home page](docs/home.png)

| Product | Checkout | Owner's orders | One order |
|---|---|---|---|
| ![Product page](docs/product.png) | ![Checkout](docs/checkout.png) | ![Order list](docs/admin-orders.png) | ![Order page](docs/admin-order.png) |

## The hard parts

**Two people buy the last item at the same moment.** `place_order()` runs inside Postgres. It locks the stock rows, checks them, reads the prices itself and creates the order in one transaction. In a local test, 60 customers raced for 7 units and exactly 7 orders went through. Rows are always locked in the same order, so carts with the same items can't deadlock.
→ [`supabase/migrations/0004_orders.sql`](supabase/migrations/0004_orders.sql)

**A payment message arrives twice, late, forged or for the wrong amount.** Only a signed message can mark an order paid, never the browser. Each message id is stored, so a repeat does nothing. A payment that arrives after the stock is gone is flagged for refund.
→ [`lib/payments/`](lib/payments), [`tests/orders.test.ts`](tests/orders.test.ts)

**A refund must never be sent twice, or forgotten.** The amount is reserved before the gateway is asked, and each refund has its own id. Cancelling an order marks the money as owed in the same transaction, so if the gateway is down the order waits in a Refunds list.
→ [`supabase/migrations/0005_order_management.sql`](supabase/migrations/0005_order_management.sql)

**Customers must only see their own data.** Row level security limits what each login can read. Every change goes through a function that only the server can call. A test fails if a new table or function is left open.
→ [`tests/security.test.ts`](tests/security.test.ts)

**Emails shouldn't be lost when the mail server is down.** The database queues each email in the same transaction as the change it reports. The app sends them and retries.
→ [`lib/email.ts`](lib/email.ts)

## Run it

You need Node.js 20.12 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000. Without a database you can browse and use the cart. For checkout, orders and the admin app:

1. Create a free project at [supabase.com](https://supabase.com).
2. In its SQL Editor, run the files in `supabase/migrations/` in order.
3. Add yourself as the owner: `insert into admins (email) values ('you@example.com');`
4. Copy `.env.example` to `.env.local` and fill in the Supabase keys. Set `PAYMENTS_PROVIDER=test`, `DEMO_LOGIN=true` and a random `PAYMENTS_WEBHOOK_SECRET`.
5. Run `npm run seed`, then restart `npm run dev`.

Customers can then use "Continue as a demo visitor". The owner logs in at `/admin` with an emailed code. For that, edit both **Magic Link** and **Confirm signup** under Authentication → Email Templates so they contain `{{ .Token }}`.

| Command | What it does |
|---|---|
| `npm test` | Database, payment and access rules, run on an in-memory Postgres |
| `npm run lint` · `npm run typecheck` | Checks |
| `npm run seed` | Load the demo products (safe to repeat) |
| `npm run placeholders` | Redraw the product pictures |

## Limits

- The payment gateway is a stand-in. A real one needs a file that implements `PaymentProvider` in `lib/payments/`.
- Unpaid orders give their stock back the next time someone checks out or the catalogue refreshes, not at the exact minute.
- The policy pages are samples, not legal advice.

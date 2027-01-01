# Wellness Store

An installable (PWA) online store for adult personal care products, sold in India. Built from `clothing-store`, with an 18+ gate, neutral branding, and ordering on WhatsApp.

**Stack:** Next.js 16 (App Router, TypeScript) · Tailwind CSS · Supabase (Postgres, Auth, Storage) · Claude API (optional photo auto-fill)

## Status

| Phase | What | State |
|---|---|---|
| 1 | Catalogue, 18+ gate, neutral branding, installable app, product admin | **Done** |
| 2 | Customer login, cart, addresses, checkout, stock, test payments | **Done** |
| 3 | Admin orders: packing, shipping, cancellations, refunds | **Done** |
| 4 | Real payment gateway | Waiting for a gateway to approve the business in writing |
| 5 | Order emails, policy pages, account deletion, security tests | **Done**, but the policies are drafts until a lawyer checks them |

**Customers order on WhatsApp.** Each product has a button that opens a chat with the owner, naming the item, size, colour and price. Set the number in `NEXT_PUBLIC_WHATSAPP_NUMBER`. WhatsApp orders don't appear in the admin app and don't lower the stock, so the owner does both by hand.

> WhatsApp's business rules ban selling adult products, so the number can be blocked. Don't use a personal number.

**The built-in checkout is switched off, not removed.** To use it, set `ordering` to `"checkout"` in `lib/siteConfig.ts`. It works only with a pretend payment gateway so far. Products, prices, delivery charges, promises and policies are demo values.

## Run it

Requires Node.js 20.12 or newer.

```bash
cd wellness-store
npm install
npm run dev
```

Open http://localhost:3000. Without Supabase keys the shop uses 14 demo products. The cart works too, but login, checkout and the admin (`/admin`) need Supabase.

| Command | What it does |
|---|---|
| `npm run build` / `npm start` | Production build / serve it (installing the app only works here, not in `dev`) |
| `npm test` | Age gate tests, plus stock, payment and access rules run against an in-memory Postgres |
| `npm run lint` · `npm run typecheck` | Checks |
| `npm run seed` | Load the demo products into Supabase (safe to re-run) |
| `npm run seed -- --reset` | ⚠ Delete **all** products, then load the demo ones |
| `npm run check:launch` | List what still has to be filled in or fixed before real customers |
| `npm run placeholders` | Redraw the demo images |

## How the 18+ gate works

- `proxy.ts` checks every request on the server. Without the `age_ok` cookie, the visitor is sent to `/age` and no product content is sent.
- **New pages are gated automatically.** To open a page to everyone, add it to `OPEN_PAGES` in `lib/age.ts`, and never put products on it.
- The answer is remembered for 30 days in one cookie that page scripts can't read.
- It is a self-declaration, not ID verification. Checkout asks again and stores the time with the order. Confirm with a lawyer that this is enough.
- It protects pages, not raw files: product photos and the Supabase catalogue can still be reached directly by someone who knows the address. Keep every photo and description non-explicit.
- Search engines can't read product pages, because they can't pass the gate. Only `/about` and `/support` are in the sitemap.

## How orders and payments work

1. **Cart:** one cookie with option ids and quantities. Names and prices are always looked up again.
2. **Checkout:** `place_order()` in the database locks the stock, checks it, adds up the prices itself and creates the order. If the total differs from what the customer saw, it stops and shows the new one. A double tap makes one order.
3. **Stock is held for 30 minutes.** Unpaid orders then expire and the stock goes back, the next time the catalogue is refreshed or someone checks out.
4. **Payment:** only a signed message to `/api/payments/webhook` can mark an order paid, never the customer's browser. Repeated messages do nothing, and a wrong amount is refused.
5. **Late or double payments** are flagged in `payments.needs_refund`. They show up in the admin under **Orders → Refunds**.

Customers can read only their own orders and can't change them. All order changes go through database functions that only the server may call.

### The owner's side (`/admin/orders`)

- **To pack → To send → On the way → Delivered.** Each step can be undone. If someone else changed the order first, the tap is refused and the page reloads.
- **Cancel and refund** works until delivery, including when a parcel comes back. The money is marked as owed in the same step, so if the gateway is down the order waits under **Refunds**.
- **Give a refund** sends back part or all of a payment without changing the order.
- Refunds can never add up to more than was paid, and a double tap is one refund.
- **History** on each order shows who did what (`order_events`, visible only to the owner).
- Customers see the courier, tracking, cancellation reason and refunds under My orders. They also get an email, see below.

**To connect a real gateway (phase 4):** add a file beside `lib/payments/testProvider.ts` that implements `PaymentProvider`, and list it in `lib/payments/index.ts`. Most gateways confirm refunds later with their own message, so also pass those to `finish_refund()`. Until then, "Check refund" asks the gateway again.

## Order emails

- Customers are emailed when an order is paid, sent, cancelled or refunded. Everyone in the `admins` table is emailed about new paid orders.
- **Emails never name a product or say what the shop sells**, because they show on lock screens. A test checks this. Keep it that way in `lib/emailText.ts`.
- The database queues each email in the same step as the change, so a broken mail server never blocks or loses anything. Failed ones are retried, at most 6 times over 3 days, whenever a payment arrives or the owner uses the orders pages. `email_outbox` shows what is stuck and why.

## Deleting an account

Customers do this under My orders, once no order or refund is open. It removes the login and saved addresses, and erases name, email, phone, street, city and PIN from past orders. What was sold, the date, the amount and the state stay for tax records. **Confirm with a lawyer and accountant that this keeps the right things.** The payment gateway, courier and mail service keep their own records.

## Security

- `npm test` checks the database rules, that every admin action and page checks for the owner, and that no table or function is left open. New ones are covered automatically.
- A content security policy allows only this site's own scripts. If a real gateway needs its own script, frame or form, add just that address in `next.config.mjs`.
- Run `npm audit` every month and update. Next.js security fixes matter here.
- Logged-in sessions end when an account is deleted. Login code limits are set in Supabase (**Authentication → Rate Limits**).

## Privacy choices

- Neutral name, icon and page descriptions, since they show on home screens and in link previews.
- The service worker stores only the offline page, never shop pages.
- `Referrer-Policy: same-origin`, so other sites don't learn which product someone viewed.
- No analytics or advertising trackers.

---

## Connect Supabase

### 1. Create the project
Create a free project at [supabase.com](https://supabase.com). Pick the Mumbai region.

### 2. Create the tables
In **SQL Editor**, run these files in order (copy-paste each and press Run):

1. `supabase/migrations/0001_init.sql` — tables, security rules, photo bucket
2. `supabase/migrations/0002_replace_product_images.sql` — safe photo updates for the admin

3. `supabase/migrations/0003_variants.sql` — price and stock for each size and colour, legal details
4. `supabase/migrations/0004_orders.sql` — addresses, orders, payments
5. `supabase/migrations/0005_order_management.sql` — packing, sending, cancelling, refunds
6. `supabase/migrations/0006_emails_and_deletion.sql` — order emails, account deletion

All are safe to run again. If you already had products, 0003 starts every option at **0 in stock**, so enter the real numbers in the admin.

### 3. Add the owner's email
Still in the SQL Editor (use lowercase):

```sql
insert into admins (email) values ('owner@example.com');
```

This one row decides who can use the admin. To change the owner, update this table; to add a second person, insert another row.

### 4. Make the login email send a code
Supabase's default login email contains a link, not a code. In **Authentication → Email Templates** (called **Authentication → Emails** in newer dashboards), edit both **Magic Link** and **Confirm signup** so they include `{{ .Token }}`, for example:

```html
<h2>Your login code</h2>
<p>Enter this code to log in: <strong>{{ .Token }}</strong></p>
<p>It expires in 1 hour. If you didn't ask for it, ignore this email.</p>
```

*Confirm signup* is used the first time someone logs in; *Magic Link* after that. Customers get the same email, so keep it neutral, and keep the code at 6 digits.

### 5. Set the site URL
In **Authentication → URL Configuration**, set **Site URL** to your live address (e.g. `https://yourshop.in`). For local testing, `http://localhost:3000` is fine.

### 6. Email sending limits
Supabase's built-in email sender is only for testing and allows just a few emails per hour. Customers log in by email, so before launch you must connect a real email provider (Resend, Brevo, Amazon SES, …) under **Authentication → SMTP Settings** (or **Emails → SMTP**).

### 7. Add your keys
```bash
cp .env.example .env.local
```
Fill in from **Project Settings → API**:
- `NEXT_PUBLIC_SUPABASE_URL` — Project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — `anon` / publishable key
- `SUPABASE_SERVICE_ROLE_KEY` — `service_role` / secret key (**keep secret**)

To try checkout, also set `PAYMENTS_PROVIDER=test` and a random `PAYMENTS_WEBHOOK_SECRET`. Anyone can then "pay" without money, so never use it on a shop that ships. Those orders are marked `is_test`.

For order emails, set the `SMTP_` values and `EMAIL_FROM`. The mail service from step 6 can do both jobs.

### 8. Load the dummy products (optional)
```bash
npm run seed
```
Restart `npm run dev`. The site now reads from Supabase. Go to http://localhost:3000/admin, enter the owner's email, and type the code from the email.

When the real products are in, remove the dummy ones from the admin, or in SQL: `delete from products where id in (select product_id from product_images where storage_path is null);`


---

## Before launch

Run `npm run check:launch` first. It finds the open placeholders and settings. These need a person:

- [ ] Written approval from the payment gateway, the courier and the hosting provider
- [ ] Real name, checked for existing trademarks ("Quiet Goods" is only a working name), in `lib/siteConfig.ts`
- [ ] Every `[PLACEHOLDER]` in `lib/siteConfig.ts`: contact, registered business, GSTIN, grievance officer, return policy
- [ ] The promises in `lib/siteConfig.ts` match what the business really does
- [ ] Material, country of origin and maker or importer filled in on each listing, and a lawyer's check of what else is required
- [ ] Delivery charges in `lib/siteConfig.ts` agreed with the courier
- [ ] `PAYMENTS_PROVIDER` is a real gateway, not `test`, and test orders are deleted
- [ ] A real email provider for login codes, with a neutral sender name, and login rate limits reviewed in Supabase
- [ ] `lib/policies.ts` checked by a lawyer, then `policiesReviewed` set to `true`
- [ ] Invoices: ask an accountant what GST invoice each order needs (the app doesn't make them)
- [ ] Demo products removed

## Where things are

| Change | File |
|---|---|
| Name, text, contact, FAQ, pack sizes, price filters | `lib/siteConfig.ts` |
| Colours | `theme/palette.ts` (and the two `offline.html` files in `public/`) |
| Age gate | `lib/age.ts`, `proxy.ts`, `app/age/` |
| Cart, checkout, orders | `lib/cart.ts`, `app/checkout/`, `app/orders/` |
| Owner's order screens | `app/admin/(app)/orders/`, `app/admin/_actions/orders.ts`, `lib/adminOrders.ts` |
| Policy pages | `lib/policies.ts` |
| Emails | `lib/emailText.ts` (wording), `lib/email.ts` (sending) |
| Payments and refunds | `lib/payments/` |
| Demo products | `lib/data/seedData.ts` |
| Database and access rules | `supabase/migrations/` |
| AI listing prompt | `app/admin/_actions/ai.ts` |

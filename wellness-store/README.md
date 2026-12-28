# Wellness Store

An installable (PWA) online store for adult personal care products, sold in India. Built from `clothing-store`, with an 18+ gate, neutral branding and no WhatsApp.

**Stack:** Next.js 14 (App Router, TypeScript) · Tailwind CSS · Supabase (Postgres, Auth, Storage) · Claude API (optional photo auto-fill)

## Status

| Phase | What | State |
|---|---|---|
| 1 | Catalogue, 18+ gate, neutral branding, installable app, product admin | **Done** |
| 2 | Customer login, cart, addresses, checkout, stock, test payments | Not started |
| 3 | Admin orders: packing, shipping, cancellations, refunds | Not started |
| 4 | Real payment gateway | Waiting for a gateway to approve the business in writing |
| 5 | Final policies, account deletion, security tests, emails | Not started |

**Customers can't order yet.** Product pages say "Ordering opens soon". Products, prices, promises and policies are demo text.

## Run it

Requires Node.js 20.12 or newer.

```bash
cd wellness-store
npm install
npm run dev
```

Open http://localhost:3000. Without Supabase keys the shop uses 14 demo products. The admin (`/admin`) needs Supabase.

| Command | What it does |
|---|---|
| `npm run build` / `npm start` | Production build / serve it (installing the app only works here, not in `dev`) |
| `npm test` | Age gate tests |
| `npm run lint` · `npm run typecheck` | Checks |
| `npm run seed` | Load the demo products into Supabase (safe to re-run) |
| `npm run seed -- --reset` | ⚠ Delete **all** products, then load the demo ones |
| `npm run placeholders` | Redraw the demo images |

## How the 18+ gate works

- `middleware.ts` checks every request on the server. Without the `age_ok` cookie, the visitor is sent to `/age` and no product content is sent.
- **New pages are gated automatically.** To open a page to everyone, add it to `OPEN_PAGES` in `lib/age.ts`, and never put products on it.
- The answer is remembered for 30 days in one cookie that page scripts can't read.
- It is a self-declaration, not ID verification. Phase 2 asks again at checkout. Confirm with a lawyer that this is enough.
- It protects pages, not raw files: product photos and the Supabase catalogue can still be reached directly by someone who knows the address. Keep every photo and description non-explicit.
- Search engines can't read product pages, because they can't pass the gate. Only `/about` and `/support` are in the sitemap.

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

Both are safe to run again.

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
<p>Enter this code to manage your shop: <strong>{{ .Token }}</strong></p>
<p>It expires in 1 hour. If you didn't ask for it, ignore this email.</p>
```

*Confirm signup* is used the very first time the owner logs in; *Magic Link* after that.

### 5. Set the site URL
In **Authentication → URL Configuration**, set **Site URL** to your live address (e.g. `https://yourshop.in`). For local testing, `http://localhost:3000` is fine.

### 6. Email sending limits
Supabase's built-in email sender is only for testing and allows just a few emails per hour. Before launch, connect a real email provider (Resend, Brevo, Amazon SES, …) under **Authentication → SMTP Settings** (or **Emails → SMTP**).

### 7. Add your keys
```bash
cp .env.example .env.local
```
Fill in from **Project Settings → API**:
- `NEXT_PUBLIC_SUPABASE_URL` — Project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — `anon` / publishable key
- `SUPABASE_SERVICE_ROLE_KEY` — `service_role` / secret key (**keep secret**)

### 8. Load the dummy products (optional)
```bash
npm run seed
```
Restart `npm run dev`. The site now reads from Supabase. Go to http://localhost:3000/admin, enter the owner's email, and type the code from the email.

When the real products are in, remove the dummy ones from the admin, or in SQL: `delete from products where id in (select product_id from product_images where storage_path is null);`


---

## Before launch

- [ ] Written approval from the payment gateway, the courier and the hosting provider
- [ ] Real name, checked for existing trademarks ("Quiet Goods" is only a working name), in `lib/siteConfig.ts`
- [ ] Every `[PLACEHOLDER]` in `lib/siteConfig.ts`: contact, registered business, GSTIN, grievance officer, return policy
- [ ] The promises in `lib/siteConfig.ts` match what the business really does
- [ ] Legal product details on each listing, such as MRP, country of origin and maker or importer (fields to be added with phase 2's product variants)
- [ ] Terms, privacy, refund and shipping pages reviewed by a lawyer
- [ ] Demo products removed

## Where things are

| Change | File |
|---|---|
| Name, text, contact, FAQ, pack sizes, price filters | `lib/siteConfig.ts` |
| Colours | `theme/palette.ts` (and the two `offline.html` files in `public/`) |
| Age gate | `lib/age.ts`, `middleware.ts`, `app/age/` |
| Demo products | `lib/data/seedData.ts` |
| Database and access rules | `supabase/migrations/` |
| AI listing prompt | `app/admin/_actions/ai.ts` |

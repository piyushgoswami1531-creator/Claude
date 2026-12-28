# Dera

Dera is a rental listings app for students in Kharar, near CU, SGC and RBU. It is a website that installs like a phone app. Visitors browse without an account and ask about a place on WhatsApp. One admin manages everything at `/admin`.

Built with Next.js 16, TypeScript, Tailwind 4 and Supabase.

## 1. Set up Supabase

1. Create a project at [supabase.com](https://supabase.com). Pick the Mumbai region.
2. Open **SQL Editor**, paste all of `supabase/migrations/20261228000000_init.sql` and run it once.
3. Optional: run `supabase/seed.sql` for 8 fake listings. Their titles start with `[DEMO]`. Delete them any time with:

   ```sql
   delete from public.listings where slug like 'demo-%';
   ```

   After running SQL by hand, public pages can take up to 5 minutes to catch up. Changes made in `/admin` show at once.

## 2. Turn off public signups

In **Authentication > Sign In / Providers**, switch off **Allow new users to sign up**. Do this even though the database already blocks anyone who is not the admin.

## 3. Create the admin

1. In **Authentication > Users**, choose **Add user > Create new user**. Enter your email and a long, unique password, and tick **Auto Confirm User**.
2. In **SQL Editor**, run this with your email:

   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'you@example.com';
   ```

   It should say 1 row was inserted. The table only accepts one admin. To change it later, run `delete from public.admins;` and insert again.

## 4. Run it on your computer

Needs Node 20.9 or newer.

```bash
cp .env.example .env.local
```

Fill in `.env.local`, then:

```bash
npm install
```

```bash
npm run dev
```

Sign in at `http://localhost:3000/admin`, open **Settings**, and set the site name and WhatsApp number. WhatsApp buttons stay hidden until a number is saved.

## 5. Put it online (Vercel)

1. Import the GitHub repository in Vercel and set **Root Directory** to `student-rentals`.
2. Add the three variables from `.env.example`. Set `NEXT_PUBLIC_SITE_URL` to your real address, for example `https://yourdomain.com`.
3. Deploy. The build reads from Supabase, so finish step 1 first.
4. If you change the domain, update `NEXT_PUBLIC_SITE_URL` and redeploy. WhatsApp messages and link previews use it.

Vercel's free plan is for non-commercial use, so check its terms if you charge for listings.

To check link previews, send yourself a listing link on WhatsApp. WhatsApp remembers previews, so add `?v=2` to the link to test again.

## Good to know

- **Near a college** means within 5 km. Change it in Settings.
- **Rented** places leave the search, but their links still open and say "Rented out".
- **Photos** are shrunk to 1600px in the browser before uploading.
- **Icon:** replace `public/icons/*`, `src/app/icon.svg` and `src/app/apple-icon.png` to use your own logo.
- **Amenities** are listed in `src/lib/options.ts`.

## Security

- Row level security is on for every table and for photo storage. Visitors can read only published listings, their photos, colleges, areas and settings.
- Everything in the settings table is public, so do not add private values to it.
- Only the user ID in `admins` can write. No API call can change that table.
- Every admin action also checks the admin on the server, and login cookies cannot be read by page scripts.
- The secret / `service_role` key is not used anywhere. Never add it.
- When you unpublish a listing its page goes at once, but someone with a photo's direct link may still see a cached copy for about a day.

`tests/security.mjs` attacks the database as a visitor and as a signed-in non-admin. Use a **test** Supabase project. Create a second, non-admin user there, then put these in `.env.test`: `TEST_ADMIN_EMAIL`, `TEST_ADMIN_PASSWORD`, `TEST_USER_EMAIL`, `TEST_USER_PASSWORD`.

```bash
npm run test:security
```

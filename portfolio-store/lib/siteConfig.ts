/**
 * ─── SITE CONFIG ─────────────────────────────────────────────────
 * Every shop-specific detail lives here.
 */
export const siteConfig = {
  name: "Corner Shelf",
  shortName: "Corner Shelf", // icon label, about 12 characters at most
  tagline: "Useful things for a small desk",
  description: "A demo store for desk, stationery and home goods, built with Next.js and Postgres.",

  // Logo: drop the file in /public and set the path, e.g. "/logo.png".
  // While null, the shop name is shown as a text wordmark.
  logo: null as string | null,

  // Absolute site URL, used for SEO.
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",

  /** Shows the "demo store" bar on every page. */
  isDemo: true,

  contact: {
    email: "hello@example.com",
    phoneDisplay: "+91 00000 00000",
    phoneTel: "+910000000000",
    hours: "Monday to Saturday, 10 AM to 6 PM",
  },

  business: {
    legalName: "Corner Shelf (demo store)",
    address: "No real address: this shop doesn't exist",
    gstin: "None (demo)",
    grievanceOfficer: { name: "Demo Person", designation: "Grievance officer", contact: "hello@example.com" },
  },

  // Delivery charges, in rupees.
  shipping: { fee: 79, freeFrom: 999 },

  currency: { code: "INR", symbol: "₹", locale: "en-IN" },

  // Home page hero.
  hero: {
    title: "Useful things\nfor a small desk.",
    subtitle: "Lamps, notebooks, mugs and pots that earn their space.",
    cta: { label: "Shop everything", href: "/shop" },
    secondaryCta: { label: "About this demo", href: "/about" },
  },

  promises: [
    { title: "Free delivery from ₹999", text: "Below that, delivery is a flat ₹79 anywhere in India." },
    { title: "Safe checkout", text: "Log in with a code, no password. Your order is confirmed only when the payment is." },
    { title: "Easy to follow", text: "See each step of your order, with tracking, under My orders." },
  ],

  about: {
    short: "A working shop where nothing is for sale.",
    story: [
      "Corner Shelf is a demo. The products are made up and payments are pretend, but the rest works like a real store: stock, orders, payments, refunds and emails.",
      "Try buying something. Use a made-up address, and pick whether the payment works or fails.",
    ],
  },

  faq: [
    { q: "Is this a real shop?", a: "No. It's a demo, so no money is taken and nothing is delivered. Please don't enter your real address." },
    { q: "How do I try the checkout?", a: "Add something to your cart, tap Checkout and continue as a demo visitor. On the payment page you choose whether the payment works or fails." },
    { q: "Can I put it on my phone?", a: "Yes. Open it in Chrome or Safari and add it to your home screen. It then opens like an app." },
    { q: "What data do you keep?", a: "A cookie that holds your cart for 30 days, and whatever you type at checkout. There are no trackers. You can delete your account under My orders once open orders are finished." },
  ],

  /** Quick picks in the admin form. Any other label can be typed in. */
  packSizes: ["Small", "Large", "A5", "A4", "500 ml", "Single", "Pack of 3"],

  // Price filter options on the shop page (in rupees). Leave min or max out for open-ended.
  priceBands: [
    { max: 499 },
    { min: 500, max: 999 },
    { min: 1000, max: 2499 },
    { min: 2500 },
  ] as { min?: number; max?: number }[],

  nav: [
    { label: "Home", href: "/" },
    { label: "Shop", href: "/shop" },
    { label: "My orders", href: "/orders" },
    { label: "About", href: "/about" },
    { label: "Support", href: "/support" },
  ],
} as const;

export type SiteConfig = typeof siteConfig;

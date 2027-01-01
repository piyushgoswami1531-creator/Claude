/**
 * How customers order:
 * - "whatsapp": a WhatsApp button on every product. No cart, checkout or order list.
 * - "checkout": cart, login and payment inside the app.
 */
const ordering = "whatsapp" as "whatsapp" | "checkout";
const byMessage = ordering === "whatsapp";

/**
 * ─── SITE CONFIG ─────────────────────────────────────────────────
 * Every shop-specific detail lives here. Replace the [PLACEHOLDER]
 * values with the business's real details before launch.
 */
export const siteConfig = {
  ordering,


  // Working name. Keep the real one neutral: it shows on the phone's home
  // screen, in browser tabs and in browsing history.
  name: "Quiet Goods",
  shortName: "Quiet Goods", // icon label, about 12 characters at most
  tagline: "Personal care, kept private",
  // Shown in link previews and search results, so keep it discreet.
  description: "Personal care essentials, ordered privately online.",

  // Logo: drop the file in /public and set the path, e.g. "/logo.png".
  // While null, the shop name is shown as a text wordmark.
  logo: null as string | null,

  // Absolute site URL, used for SEO.
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",

  minimumAge: 18,

  contact: {
    email: "[support@email.com]",
    // Phone number as shown to customers, and in tel: format.
    phoneDisplay: "[+91 00000 00000]",
    phoneTel: "+910000000000",
    hours: "[Monday to Saturday, 10 AM to 6 PM]",
  },

  // Shown on the support page. Have these checked by a lawyer before launch.
  business: {
    legalName: "[Registered business name]",
    address: "[Registered address, city, state, PIN]",
    gstin: "[GSTIN]",
    grievanceOfficer: { name: "[Name]", designation: "[Designation]", contact: "[grievance@email.com]" },
  },

  /** Set to true once a lawyer has checked lib/policies.ts. Until then the pages say "Draft". */
  policiesReviewed: false as boolean,

  // Draft delivery charges, in rupees. Confirm with the courier.
  shipping: { fee: 79, freeFrom: 999 },

  currency: { code: "INR", symbol: "₹", locale: "en-IN" },

  // Home page hero.
  hero: {
    title: "Personal care,\nkept private.",
    subtitle: "Massagers, lubricants, condoms and care products in plain packaging.",
    cta: { label: "Shop the range", href: "/shop" },
    secondaryCta: { label: "How we protect your privacy", href: "/about" },
  },

  // Draft promises. Only keep the ones the business can really honour.
  promises: [
    { title: "Plain packaging", text: "Orders go out in an unmarked box with a neutral sender name. Nothing outside says what's inside." },
    { title: "Private by default", text: "We ask only for what we need to deliver your order, and we never share what you bought for advertising." },
    { title: "Straight answers", text: "Listings say what a product is and what it's made of. No exaggerated claims." },
  ],

  about: {
    short: "A calm, private place to buy personal care products.",
    story: [
      "Buying personal care products shouldn't be awkward. We built a shop that treats them like any other everyday essential.",
      "That means clear descriptions, photos of products and nothing else, plain packaging, and as little personal data as we can manage.",
      "This shop is for adults only. We ask everyone to confirm their age before they see the products.",
    ],
  },

  faq: [
    { q: "What does the package look like?", a: "A plain box with a neutral sender name. The product and shop category are not mentioned on the outside." },
    { q: "Who can shop here?", a: "Adults aged 18 and over. You confirm your age before browsing." },
    { q: "How do I order?", a: byMessage
      ? "Tap the WhatsApp button on a product. WhatsApp opens with a message that names the item, and you press send. We reply with the total, how to pay and when it will arrive."
      : "Add products to your cart, log in with a code we email you, and check out right here." },
    { q: "Can I return a product?", a: "Damaged, faulty or wrong items can always be sent back. Opened personal care products can't be returned otherwise, for hygiene reasons. See Returns and refunds at the bottom of the page." },
    { q: "What data do you keep?", a: byMessage
      ? "While browsing: one cookie that remembers you confirmed your age, for 30 days. When you order on WhatsApp: your phone number, WhatsApp name, the chat and your delivery address. There are no advertising trackers. Your chat also stays on your own phone until you delete it."
      : "While browsing: one cookie that remembers you confirmed your age and one that holds your cart, each for 30 days. When you order: your email, delivery address, phone number and what you bought. There are no advertising trackers. You can delete your account at any time under My orders, once open orders are finished." },
  ],

  /** Quick picks in the admin form. Any other label can be typed in. */
  packSizes: ["30 ml", "50 ml", "100 ml", "Pack of 3", "Pack of 10", "One size"],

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
    ...(byMessage ? [] : [{ label: "My orders", href: "/orders" }]),
    { label: "Privacy promise", href: "/about" },
    { label: "Support", href: "/support" },
  ],
} as const;

export type SiteConfig = typeof siteConfig;

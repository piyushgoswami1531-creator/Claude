import { siteConfig } from "@/lib/siteConfig";

const priceFormatter = new Intl.NumberFormat(siteConfig.currency.locale, {
  style: "currency",
  currency: siteConfig.currency.code,
  maximumFractionDigits: 0,
});

export const formatPrice = (amount: number) => priceFormatter.format(amount);

/** Order amounts are stored in paise. Shows paise only when there are any. */
export const formatPaise = (paise: number) =>
  paise % 100 === 0 ? formatPrice(paise / 100) : new Intl.NumberFormat(siteConfig.currency.locale, { style: "currency", currency: siteConfig.currency.code }).format(paise / 100);

export const discountPercent = (price: number, sale: number) => Math.round(((price - sale) / price) * 100);

/** "Plain Storage Pouch!" → "plain-storage-pouch" */
export const slugify = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "product";

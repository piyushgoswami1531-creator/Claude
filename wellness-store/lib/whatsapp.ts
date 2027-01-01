import { formatPrice } from "@/lib/format";
import { siteConfig } from "@/lib/siteConfig";

/** True while customers order by message. The cart and checkout are then switched off. */
export const orderOnWhatsApp: boolean = siteConfig.ordering === "whatsapp";

/** Digits with the country code, as wa.me needs them, or null if it isn't a usable number. */
export function parseWhatsAppNumber(raw: string | undefined): string | null {
  const digits = (raw ?? "").replace(/\D/g, "").replace(/^0+/, "");
  if (/^[6-9]\d{9}$/.test(digits)) return `91${digits}`; // an Indian mobile number without +91
  return /^[1-9]\d{10,14}$/.test(digits) ? digits : null;
}

export const whatsAppNumber = parseWhatsAppNumber(process.env.NEXT_PUBLIC_WHATSAPP_NUMBER);

export type Enquiry = {
  name: string;
  slug: string;
  inStock: boolean;
  /** What the customer picked, or every choice when they haven't picked yet. */
  sizes: string[];
  colours: string[];
  price: number;
  /** The price depends on a choice that hasn't been made. */
  priceFrom?: boolean;
};

const choice = (label: string, values: string[]) =>
  values.length === 0 ? null : values.length === 1 ? `${label}: ${values[0]}` : `${label}: not chosen yet (${values.join(", ")})`;

/** The message waiting in the customer's WhatsApp. They still have to press send. */
export function enquiryMessage(e: Enquiry): string {
  return [
    e.inStock ? "Hi! I'd like to order this:" : "Hi! Will this be back in stock?",
    "",
    `*${e.name}*`,
    choice("Pack or size", e.sizes),
    choice("Colour", e.colours),
    `Price: ${e.priceFrom ? "from " : ""}${formatPrice(e.price)}`,
    "",
    `${siteConfig.url.replace(/\/$/, "")}/product/${e.slug}`,
    "",
    `I'm ${siteConfig.minimumAge} or older.`,
  ].filter((line) => line !== null).join("\n");
}

export const whatsAppLink = (number: string, e: Enquiry) => `https://wa.me/${number}?text=${encodeURIComponent(enquiryMessage(e))}`;

import { siteUrl } from "./env";
import { amount } from "./format";
import type { Listing, Settings } from "./types";

/** Null when no number is set, so buttons can hide instead of opening a broken chat. */
export function waLink(number: string, text: string): string | null {
  return number ? `https://wa.me/${number}?text=${encodeURIComponent(text)}` : null;
}

export function listingMessage(template: string, l: Pick<Listing, "title" | "rent" | "slug"> & { area: { name: string } }) {
  const values: Record<string, string> = {
    title: l.title,
    area: l.area.name,
    rent: amount(l.rent),
    url: `${siteUrl}/listings/${l.slug}`,
  };
  return template.replace(/\{(title|area|rent|url)\}/g, (_, k: string) => values[k]);
}

export const listingWaLink = (s: Settings, l: Parameters<typeof listingMessage>[1]) =>
  waLink(s.whatsapp_number, listingMessage(s.message_template, l));

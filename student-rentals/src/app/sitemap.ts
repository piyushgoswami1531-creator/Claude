import type { MetadataRoute } from "next";
import { getSitemapListings } from "@/lib/data";
import { siteUrl } from "@/lib/env";

export const revalidate = 300;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const listings = await getSitemapListings();
  return [
    { url: siteUrl },
    { url: `${siteUrl}/listings` },
    ...listings.map((l) => ({ url: `${siteUrl}/listings/${l.slug}`, lastModified: l.updated_at })),
  ];
}

import type { MetadataRoute } from "next";
import { getColleges, getSitemapListings } from "@/lib/data";
import { siteUrl } from "@/lib/env";

export const revalidate = 300;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [colleges, listings] = await Promise.all([getColleges(), getSitemapListings()]);
  return [
    { url: siteUrl },
    { url: `${siteUrl}/listings` },
    ...colleges.map((c) => ({ url: `${siteUrl}/listings?college=${c.slug}` })),
    ...listings.map((l) => ({ url: `${siteUrl}/listings/${l.slug}`, lastModified: l.updated_at })),
  ];
}

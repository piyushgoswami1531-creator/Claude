import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/siteConfig";

/** Only the open pages: product pages sit behind the 18+ gate, so search engines can't read them. */
export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteConfig.url.replace(/\/$/, "");
  return ["/about", "/support"].map((path) => ({ url: `${base}${path}`, changeFrequency: "monthly" as const }));
}

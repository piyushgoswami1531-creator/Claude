import type { MetadataRoute } from "next";
import { POLICIES } from "@/lib/policies";
import { siteConfig } from "@/lib/siteConfig";

/** Only the open pages: product pages sit behind the 18+ gate, so search engines can't read them. */
export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteConfig.url.replace(/\/$/, "");
  return ["/about", "/support", ...POLICIES.map((p) => `/policies/${p.slug}`)].map((path) => ({ url: `${base}${path}`, changeFrequency: "monthly" as const }));
}

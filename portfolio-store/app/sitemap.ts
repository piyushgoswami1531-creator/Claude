import type { MetadataRoute } from "next";
import { POLICIES } from "@/lib/policies";
import { getProducts } from "@/lib/queries";
import { siteConfig } from "@/lib/siteConfig";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { products } = await getProducts();
  const base = siteConfig.url.replace(/\/$/, "");
  return ["/", "/shop", ...products.map((p) => `/product/${p.slug}`), "/about", "/support", ...POLICIES.map((p) => `/policies/${p.slug}`)].map((path) => ({ url: `${base}${path}`, changeFrequency: "monthly" as const }));
}

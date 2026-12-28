import type { Metadata } from "next";
import ShopView from "@/components/shop/ShopView";
import { parseFilters } from "@/lib/catalog";
import { getProducts } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Shop all",
  description: "Browse the full range.",
};

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function ShopPage({ searchParams: searchParamsPromise }: Props) {
  const searchParams = await searchParamsPromise;
  const filters = parseFilters(searchParams);
  const { products, categories } = await getProducts();
  const top = categories.filter((c) => c.parent_id === null).sort((a, b) => a.sort_order - b.sort_order);

  const chosen = top.find((c) => c.slug === filters.category);
  const title = filters.q
    ? `Results for “${filters.q}”`
    : chosen?.name ?? (filters.featured ? "Featured" : filters.sort === "newest" ? "New Arrivals" : "Shop all");

  return (
    <ShopView
      title={title}
      description="The full range, packed plainly and delivered to your door."
      crumbs={[{ label: "Home", href: "/" }, { label: "Shop" }]}
      baseProducts={products}
      categories={categories}
      filters={filters}
      basePath="/shop"
      categoryOptions={top.map((c) => ({ slug: c.slug, name: c.name }))}
    />
  );
}

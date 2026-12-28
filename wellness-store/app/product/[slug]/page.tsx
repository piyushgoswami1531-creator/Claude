import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ProductRail from "@/components/home/ProductRail";
import Gallery from "@/components/product/Gallery";
import ProductPurchase from "@/components/product/ProductPurchase";
import Breadcrumbs, { type Crumb } from "@/components/ui/Breadcrumbs";
import { effectivePrice, sortSizes } from "@/lib/catalog";
import { discountPercent, formatPrice } from "@/lib/format";
import { getProductBySlug, getProducts, getRelated } from "@/lib/queries";
import { siteConfig } from "@/lib/siteConfig";

type Props = { params: { slug: string } };

export const revalidate = 60;

export async function generateStaticParams() {
  return (await getProducts()).products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = await getProductBySlug(params.slug);
  if (!found) return {};
  const { product } = found;
  const cover = product.images[0];
  return {
    title: product.name,
    description: product.description ?? `${product.name} — ${formatPrice(effectivePrice(product))} at ${siteConfig.name}.`,
    alternates: { canonical: `/product/${product.slug}` },
    openGraph: {
      title: product.name,
      description: product.description ?? undefined,
      images: cover && !cover.url.endsWith(".svg") ? [{ url: cover.url, width: cover.width, height: cover.height }] : undefined,
    },
  };
}

export default async function ProductPage({ params }: Props) {
  const found = await getProductBySlug(params.slug);
  if (!found) notFound();
  const { product, category, parent } = found;
  const related = await getRelated(product);

  const price = effectivePrice(product);
  const onSale = product.sale_price !== null;

  const crumbs: Crumb[] = [{ label: "Shop", href: "/shop" }];
  if (parent) crumbs.push({ label: parent.name, href: `/shop/${parent.slug}` });
  if (category) crumbs.push({ label: category.name, href: `/shop/${category.slug}` });

  return (
    <>
      <div className="container pb-8 pt-4 md:pt-8">
        <Breadcrumbs items={crumbs} />
        <div className="grid gap-8 md:grid-cols-2 md:gap-12 lg:gap-16">
          <Gallery images={product.images} name={product.name} />

          <div className="md:sticky md:top-28 md:self-start">
            {category && <p className="eyebrow mb-3">{category.name}</p>}
            <h1 className="text-3xl leading-tight md:text-5xl">{product.name}</h1>

            <div className="mt-4 flex flex-wrap items-baseline gap-3">
              <span className="text-2xl font-semibold text-ink-deep md:text-3xl">{formatPrice(price)}</span>
              {onSale && (
                <>
                  <span className="text-lg text-ink/75 line-through">{formatPrice(product.price)}</span>
                  <span className="rounded-full bg-primary px-2.5 py-1 text-sm font-semibold text-canvas">
                    Save {discountPercent(product.price, product.sale_price!)}%
                  </span>
                </>
              )}
            </div>
            <p className={`mt-2 text-sm font-medium ${product.in_stock ? "text-ink/75" : "text-ink-deep"}`}>
              {product.in_stock ? "In stock" : "Sold out"}
            </p>

            {product.description && <p className="mt-6 text-base leading-relaxed text-ink/80 md:text-lg">{product.description}</p>}

            <div className="mt-8">
              <ProductPurchase sizes={sortSizes(product.sizes)} colours={product.colours} inStock={product.in_stock} />
            </div>

            <p className="mt-8 border-t border-surface-strong pt-6 text-[15px] leading-relaxed text-ink/80">
              Sent in a plain box with a neutral sender name. See our <Link href="/about" className="text-ink-deep underline underline-offset-4">privacy promise</Link>.
            </p>
          </div>
        </div>
      </div>

      {related.length > 0 && <ProductRail title="More like this" href={`/shop/${parent?.slug ?? category?.slug ?? ""}`} products={related} />}
    </>
  );
}

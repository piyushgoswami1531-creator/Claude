import CategoryCards from "@/components/home/CategoryCards";
import Hero from "@/components/home/Hero";
import ProductRail from "@/components/home/ProductRail";
import PromiseStrip from "@/components/home/PromiseStrip";
import InstallPrompt from "@/components/pwa/InstallPrompt";
import { getFeatured, getNewArrivals, getTopCategories } from "@/lib/queries";
import { siteConfig } from "@/lib/siteConfig";

export const revalidate = 60;

export default async function HomePage() {
  const [categories, newArrivals, featured] = await Promise.all([getTopCategories(), getNewArrivals(8), getFeatured(8)]);

  return (
    <>
      <Hero />
      <div className="container"><PromiseStrip /></div>
      <CategoryCards categories={categories} />
      <ProductRail title="Featured" href="/shop?featured=1" products={featured} tinted />
      <ProductRail title="New in" href="/shop?sort=newest" products={newArrivals} />
      <div className="container">
        <InstallPrompt
          dismissKey="shop-install-dismissed"
          title="Keep the shop on your phone"
          text={`It shows as “${siteConfig.shortName}” on your home screen.`}
        />
      </div>
    </>
  );
}

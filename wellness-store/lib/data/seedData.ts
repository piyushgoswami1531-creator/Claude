/**
 * Dummy catalogue for the prototype. Used directly by the site until
 * Supabase is connected, and by the seed script to fill the database.
 * Images are generated placeholders in /public/placeholders.
 * Products, prices and claims are made up: replace them before launch.
 */
import type { Category, Product } from "@/lib/types";

// Shape drawn by scripts/generate-placeholders.ts for each product image.
export type Shape = "bottle" | "tube" | "box" | "jar" | "pouch" | "device";

type SeedCategory = Omit<Category, "id" | "parent_id"> & { parent: string | null; shape: Shape };

const top = (name: string, slug: string, shape: Shape, sort_order: number, description: string): SeedCategory => ({
  name, slug, shape, sort_order, description, parent: null, image_url: `/placeholders/category-${slug}.svg`,
});
const sub = (name: string, slug: string, parent: string, shape: Shape, sort_order: number): SeedCategory => ({
  name, slug, parent, shape, sort_order, description: null, image_url: null,
});

export const seedCategories: SeedCategory[] = [
  top("Personal Massagers", "personal-massagers", "device", 1, "Compact and full-size massagers"),
  sub("Compact", "compact-massagers", "personal-massagers", "device", 1),
  sub("Full-Size", "full-size-massagers", "personal-massagers", "box", 2),
  top("Lubricants", "lubricants", "bottle", 2, "Water-based and silicone-based"),
  sub("Water-Based", "water-based-lubricants", "lubricants", "bottle", 1),
  sub("Silicone-Based", "silicone-based-lubricants", "lubricants", "tube", 2),
  top("Condoms", "condoms", "box", 3, "Everyday packs from licensed makers"),
  top("Massage & Body", "massage-and-body", "jar", 4, "Oils and candles"),
  top("Care & Storage", "care-and-storage", "pouch", 5, "Cleaners, pouches and cases"),
];

export type SeedProduct = {
  name: string;
  slug: string;
  category: string; // category slug
  shape: Shape;
  description: string;
  price: number;
  sale_price?: number;
  sizes: string[];
  /** Price of a size when it differs from `price`. */
  sizePrices?: Record<string, number>;
  colours: string[];
  featured?: boolean;
  in_stock?: boolean;
};

export const seedProducts: SeedProduct[] = [
  { name: "Compact Personal Massager", slug: "compact-personal-massager", category: "compact-massagers", shape: "device",
    description: "A small rechargeable massager with a smooth silicone surface. Fits in the palm and comes with a charging cable.",
    price: 1799, sale_price: 1499, sizes: [], colours: ["Navy", "Pink"], featured: true },
  { name: "Travel Mini Massager", slug: "travel-mini-massager", category: "compact-massagers", shape: "device",
    description: "Pocket-sized, with a travel lock and a plain storage pouch.",
    price: 1299, sizes: [], colours: ["Black"] },
  { name: "Dual-Speed Massager", slug: "dual-speed-massager", category: "compact-massagers", shape: "device",
    description: "Two speeds and one button. Silicone body, charged by USB.",
    price: 2199, sizes: [], colours: ["Purple", "Grey"] },
  { name: "Full-Size Wand Massager", slug: "full-size-wand-massager", category: "full-size-massagers", shape: "box",
    description: "A cordless wand massager with a flexible head and several speed settings.",
    price: 3499, sale_price: 2999, sizes: [], colours: ["White", "Black"], featured: true },
  { name: "Corded Wand Massager", slug: "corded-wand-massager", category: "full-size-massagers", shape: "box",
    description: "A mains-powered wand massager with a wide silicone head and a long cable.",
    price: 2799, sizes: [], colours: ["White"], in_stock: false },
  { name: "Water-Based Lubricant", slug: "water-based-lubricant", category: "water-based-lubricants", shape: "bottle",
    description: "A fragrance-free, water-based lubricant. Rinses off with water.",
    price: 399, sizes: ["50 ml", "100 ml"], sizePrices: { "100 ml": 649 }, colours: [], featured: true },
  { name: "Aloe Water-Based Lubricant", slug: "aloe-water-based-lubricant", category: "water-based-lubricants", shape: "bottle",
    description: "A water-based lubricant with aloe vera, in a flip-top bottle.",
    price: 449, sale_price: 379, sizes: ["50 ml", "100 ml"], sizePrices: { "100 ml": 629 }, colours: [] },
  { name: "Silicone-Based Lubricant", slug: "silicone-based-lubricant", category: "silicone-based-lubricants", shape: "tube",
    description: "A long-lasting silicone-based lubricant. Not for use with silicone products.",
    price: 699, sizes: ["30 ml", "50 ml"], sizePrices: { "50 ml": 999 }, colours: [] },
  { name: "Classic Condoms", slug: "classic-condoms", category: "condoms", shape: "box",
    description: "Smooth natural rubber latex condoms, individually wrapped.",
    price: 199, sizes: ["Pack of 3", "Pack of 10"], sizePrices: { "Pack of 10": 499 }, colours: [], featured: true },
  { name: "Ultra-Thin Condoms", slug: "ultra-thin-condoms", category: "condoms", shape: "box",
    description: "Thinner natural rubber latex condoms, individually wrapped.",
    price: 299, sale_price: 249, sizes: ["Pack of 3", "Pack of 10"], sizePrices: { "Pack of 10": 699 }, colours: [] },
  { name: "Unscented Massage Oil", slug: "unscented-massage-oil", category: "massage-and-body", shape: "bottle",
    description: "A light body massage oil with no added fragrance. Not for use with latex.",
    price: 549, sizes: ["100 ml"], colours: [] },
  { name: "Warm Massage Candle", slug: "warm-massage-candle", category: "massage-and-body", shape: "jar",
    description: "A soy-wax candle that melts into a massage oil. Test the temperature before use.",
    price: 899, sale_price: 749, sizes: ["100 ml"], colours: [], featured: true },
  { name: "Product Cleaning Spray", slug: "product-cleaning-spray", category: "care-and-storage", shape: "bottle",
    description: "An alcohol-free spray for cleaning silicone products before and after use.",
    price: 349, sizes: ["100 ml"], colours: [] },
  { name: "Plain Storage Pouch", slug: "plain-storage-pouch", category: "care-and-storage", shape: "pouch",
    description: "A lined cotton drawstring pouch with no logo or label.",
    price: 299, sizes: ["One size"], colours: ["Navy", "Grey"] },
];

/** Number of placeholder images generated per product. */
export const IMAGES_PER_PRODUCT = 2;
export const IMAGE_SIZE = { width: 800, height: 1000 };

/** Every size and colour combination, with made-up stock. */
export const seedVariants = (p: SeedProduct) =>
  (p.sizes.length ? p.sizes : [""]).flatMap((size) =>
    (p.colours.length ? p.colours : [""]).map((colour) => ({ size, colour, price: p.sizePrices?.[size] ?? null, stock: p.in_stock === false ? 0 : 20 })),
  );

/** Demo text for the legal details every listing needs. */
export const SEED_LEGAL = { material: null, country_of_origin: "[Country of origin]", maker: "[Manufacturer or importer, with address]" };

// ─── Build typed objects the site can use without a database ───

export const mockCategories: Category[] = seedCategories.map((c) => ({
  id: `cat-${c.slug}`,
  parent_id: c.parent ? `cat-${c.parent}` : null,
  name: c.name,
  slug: c.slug,
  description: c.description,
  image_url: c.image_url,
  sort_order: c.sort_order,
}));

const DAY = 24 * 60 * 60 * 1000;
const BASE_DATE = Date.UTC(2026, 11, 1);

export const mockProducts: Product[] = seedProducts.map((p, i) => ({
  id: `prod-${p.slug}`,
  category_id: `cat-${p.category}`,
  name: p.name,
  slug: p.slug,
  description: p.description,
  price: p.price,
  sale_price: p.sale_price ?? null,
  sizes: p.sizes,
  colours: p.colours,
  in_stock: p.in_stock ?? true,
  is_featured: p.featured ?? false,
  // Spread creation dates so "New Arrivals" has a stable order.
  created_at: new Date(BASE_DATE - ((i * 7) % 24) * DAY).toISOString(),
  ...SEED_LEGAL,
  variants: seedVariants(p).map((v, n) => ({ id: `var-${p.slug}-${n}`, ...v })),
  images: Array.from({ length: IMAGES_PER_PRODUCT }, (_, n) => ({
    url: `/placeholders/${p.slug}-${n + 1}.svg`,
    ...IMAGE_SIZE,
    alt: `${p.name} — photo ${n + 1}`,
    sort_order: n,
  })),
}));

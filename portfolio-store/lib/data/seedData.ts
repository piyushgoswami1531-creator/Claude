/**
 * Dummy catalogue for the prototype. Used directly by the site until
 * Supabase is connected, and by the seed script to fill the database.
 * Images are generated placeholders in /public/placeholders.
 * Products and prices are made up.
 */
import type { Category, Product } from "@/lib/types";

// Shape drawn by scripts/generate-placeholders.ts for each product image.
export type Shape = "bottle" | "tube" | "box" | "jar" | "pouch" | "lamp" | "book" | "mug" | "pot";

type SeedCategory = Omit<Category, "id" | "parent_id"> & { parent: string | null; shape: Shape };

const top = (name: string, slug: string, shape: Shape, sort_order: number, description: string): SeedCategory => ({
  name, slug, shape, sort_order, description, parent: null, image_url: `/placeholders/category-${slug}.svg`,
});
const sub = (name: string, slug: string, parent: string, shape: Shape, sort_order: number): SeedCategory => ({
  name, slug, parent, shape, sort_order, description: null, image_url: null,
});

export const seedCategories: SeedCategory[] = [
  top("Desk", "desk", "lamp", 1, "Lights, stands and trays"),
  sub("Lighting", "lighting", "desk", "lamp", 1),
  sub("Organisers", "organisers", "desk", "box", 2),
  top("Stationery", "stationery", "book", 2, "Notebooks and pens"),
  sub("Notebooks", "notebooks", "stationery", "book", 1),
  sub("Pens & Pencils", "pens-and-pencils", "stationery", "tube", 2),
  top("Kitchen", "kitchen", "mug", 3, "Mugs, jars and bottles"),
  top("Plants", "plants", "pot", 4, "Pots and watering"),
  top("Bags & Pouches", "bags-and-pouches", "pouch", 5, "For cables, pens and laptops"),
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
  { name: "Folding Desk Lamp", slug: "folding-desk-lamp", category: "lighting", shape: "lamp",
    description: "Folds flat for a small desk. Three brightness levels, charged by USB-C.",
    price: 1799, sale_price: 1499, sizes: [], colours: ["Navy", "White"], featured: true },
  { name: "Clip-On Reading Light", slug: "clip-on-reading-light", category: "lighting", shape: "lamp",
    description: "Clips to a book or shelf. The arm bends and stays where you put it.",
    price: 699, sizes: [], colours: ["Black"] },
  { name: "Stacking Letter Tray", slug: "stacking-letter-tray", category: "organisers", shape: "box",
    description: "An open tray for A4 paper. Two or more lock together.",
    price: 549, sizes: ["Single", "Set of 3"], sizePrices: { "Set of 3": 1399 }, colours: ["Grey", "White"] },
  { name: "Desktop Drawer Box", slug: "desktop-drawer-box", category: "organisers", shape: "box",
    description: "Two shallow drawers for chargers, clips and other small things.",
    price: 1299, sizes: [], colours: ["Blue"], in_stock: false },
  { name: "Dotted Notebook", slug: "dotted-notebook", category: "notebooks", shape: "book",
    description: "160 numbered pages of 100 gsm paper. Lies flat when open.",
    price: 399, sizes: ["A5", "A4"], sizePrices: { A4: 649 }, colours: ["Navy", "Mustard"], featured: true },
  { name: "Pocket Notebook", slug: "pocket-notebook", category: "notebooks", shape: "book",
    description: "A stitched notebook that fits a shirt pocket. Plain pages.",
    price: 149, sizes: ["Single", "Pack of 3"], sizePrices: { "Pack of 3": 379 }, colours: [] },
  { name: "Gel Pen Set", slug: "gel-pen-set", category: "pens-and-pencils", shape: "tube",
    description: "0.5 mm gel pens in a card tube. Refills fit all of them.",
    price: 249, sale_price: 199, sizes: ["Pack of 5", "Pack of 10"], sizePrices: { "Pack of 10": 379 }, colours: ["Black", "Blue"] },
  { name: "Stoneware Mug", slug: "stoneware-mug", category: "kitchen", shape: "mug",
    description: "A heavy 350 ml mug with a wide handle. Safe in the dishwasher and microwave.",
    price: 449, sizes: [], colours: ["Navy", "Mustard", "White"], featured: true },
  { name: "Airtight Glass Jar", slug: "airtight-glass-jar", category: "kitchen", shape: "jar",
    description: "A clear jar with a clamp lid, for coffee, tea or snacks.",
    price: 349, sizes: ["500 ml", "1 litre"], sizePrices: { "1 litre": 499 }, colours: [] },
  { name: "Insulated Steel Bottle", slug: "insulated-steel-bottle", category: "kitchen", shape: "bottle",
    description: "A double-walled steel bottle with a leakproof cap.",
    price: 999, sale_price: 849, sizes: ["500 ml", "750 ml"], sizePrices: { "750 ml": 1099 }, colours: ["Navy", "Green"], featured: true },
  { name: "Self-Watering Pot", slug: "self-watering-pot", category: "plants", shape: "pot",
    description: "A pot with a hidden tank below. Fill it and the plant drinks for about a week.",
    price: 599, sizes: ["Small", "Large"], sizePrices: { Large: 899 }, colours: ["White", "Grey"], featured: true },
  { name: "Terracotta Planter", slug: "terracotta-planter", category: "plants", shape: "pot",
    description: "An unglazed clay pot with a drainage hole and saucer.",
    price: 299, sizes: ["Small", "Large"], sizePrices: { Large: 479 }, colours: [] },
  { name: "Cable Pouch", slug: "cable-pouch", category: "bags-and-pouches", shape: "pouch",
    description: "A zipped pouch with elastic loops for cables, adapters and drives.",
    price: 649, sizes: [], colours: ["Grey", "Navy"] },
  { name: "Canvas Laptop Sleeve", slug: "canvas-laptop-sleeve", category: "bags-and-pouches", shape: "pouch",
    description: "Padded canvas with a soft lining and a pocket for the charger.",
    price: 1199, sale_price: 999, sizes: ["13 inch", "15 inch"], colours: ["Grey"] },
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
export const SEED_LEGAL = { material: null, country_of_origin: "India", maker: "Made up for this demo" };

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

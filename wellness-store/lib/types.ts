export type Category = {
  id: string;
  parent_id: string | null;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  sort_order: number;
};

export type ProductImage = {
  url: string;
  width: number;
  height: number;
  alt: string | null;
  sort_order: number;
};

/** One buyable version of a product: a pack or size, a colour, or both. */
export type Variant = {
  id: string;
  size: string; // "" when the product has no sizes
  colour: string;
  price: number | null; // null: same as the product
  stock: number;
};

export type Product = {
  id: string;
  category_id: string;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  sale_price: number | null;
  sizes: string[];
  colours: string[];
  /** For sale, and at least one variant has stock. */
  in_stock: boolean;
  is_featured: boolean;
  created_at: string;
  material: string | null;
  country_of_origin: string | null;
  maker: string | null;
  images: ProductImage[];
  variants: Variant[];
};

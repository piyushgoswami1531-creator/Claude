/** A photo as the admin form holds it. Seed placeholders have no storage_path. */
export type AdminPhoto = {
  storage_path: string | null;
  url: string;
  width: number;
  height: number;
};

export type AdminVariant = { size: string; colour: string; price: number | null; stock: number };

/** `was` is the stock shown when the form opened, so sales made meanwhile are kept. */
export type VariantInput = AdminVariant & { was: number };

export type AdminProduct = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  category_id: string;
  price: number;
  sale_price: number | null;
  sizes: string[];
  colours: string[];
  in_stock: boolean;
  is_featured: boolean;
  created_at: string;
  material: string | null;
  country_of_origin: string | null;
  maker: string | null;
  images: AdminPhoto[];
  variants: AdminVariant[];
};

export type AdminCategory = { id: string; parent_id: string | null; name: string; sort_order: number };

export type ProductInput = {
  name: string;
  description: string;
  category_id: string;
  price: number;
  sale_price: number | null;
  sizes: string[];
  colours: string[];
  in_stock: boolean;
  is_featured: boolean;
  material: string;
  country_of_origin: string;
  maker: string;
  images: AdminPhoto[];
  variants: VariantInput[];
};

export type ActionResult<T = undefined> = { ok: true; data: T } | { ok: false; message: string };

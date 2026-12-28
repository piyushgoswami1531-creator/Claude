export type Photo = { path: string; width: number; height: number };
export type College = { id: string; slug: string; short_name: string; name: string; sort_order: number };
export type Area = { id: string; name: string; sort_order: number };

export type Settings = {
  site_name: string;
  whatsapp_number: string;
  message_template: string;
  general_message: string;
  nearby_km: number;
};

export type ListingType = "pg" | "flat" | "house" | "room";
export type Gender = "boys" | "girls" | "any";
export type Furnishing = "unfurnished" | "semi" | "full";
export type Sharing = "single" | "double" | "triple";

export type Distance = { distance_km: number; college: Pick<College, "id" | "short_name" | "name" | "sort_order"> };

export type Listing = {
  id: string;
  slug: string;
  title: string;
  description: string;
  type: ListingType;
  rent: number;
  deposit: number;
  area_id: string;
  area: { name: string };
  gender: Gender;
  furnishing: Furnishing;
  sharing: Sharing | null;
  amenities: string[];
  house_rules: string;
  available_from: string | null;
  map_url: string | null;
  photos: Photo[];
  is_available: boolean;
  is_featured: boolean;
  is_published: boolean;
  created_at: string;
  updated_at: string;
  distances: Distance[];
};

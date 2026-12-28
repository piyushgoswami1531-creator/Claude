import type { Furnishing, Gender, ListingType, Sharing } from "./types";

export const TYPES: Record<ListingType, string> = { pg: "PG", flat: "Flat", house: "House", room: "Room" };
export const GENDERS: Record<Gender, string> = { boys: "Boys", girls: "Girls", any: "Anyone" };
export const FURNISHINGS: Record<Furnishing, string> = {
  full: "Furnished",
  semi: "Semi-furnished",
  unfurnished: "Unfurnished",
};
export const SHARINGS: Record<Sharing, string> = { single: "Single", double: "Double", triple: "Triple" };

export const AMENITIES: Record<string, string> = {
  wifi: "Wi-Fi",
  ac: "AC",
  meals: "Meals",
  laundry: "Laundry",
  geyser: "Geyser",
  ro_water: "RO water",
  power_backup: "Power backup",
  attached_bathroom: "Attached bathroom",
  kitchen: "Kitchen",
  fridge: "Fridge",
  study_table: "Study table",
  balcony: "Balcony",
  parking: "Parking",
  cctv: "CCTV",
  housekeeping: "Housekeeping",
};

export const keys = <K extends string>(o: Record<K, unknown>) => Object.keys(o) as K[];
export const isKey = <K extends string>(o: Record<K, unknown>, v: unknown): v is K =>
  typeof v === "string" && Object.hasOwn(o, v);

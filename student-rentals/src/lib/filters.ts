import { AMENITIES, FURNISHINGS, GENDERS, SHARINGS, TYPES, isKey, keys } from "./options";
import type { Furnishing, Gender, ListingType, Sharing } from "./types";

export const BUDGET_MIN = 2000;
export const BUDGET_MAX = 40000; // The top of the slider means "no upper limit".
export const BUDGET_STEP = 500;
export const PAGE_SIZE = 24;

export type Sort = "newest" | "price-low" | "price-high";
export const SORTS: Record<Sort, string> = {
  newest: "Newest first",
  "price-low": "Price: low to high",
  "price-high": "Price: high to low",
};

export type Filters = {
  type: ListingType[];
  min: number;
  max: number;
  college: string | null;
  gender: Exclude<Gender, "any"> | null;
  furnishing: Furnishing[];
  sharing: Sharing[];
  amenities: string[];
  sort: Sort;
};

export const NO_FILTERS: Filters = {
  type: [], min: BUDGET_MIN, max: BUDGET_MAX, college: null, gender: null,
  furnishing: [], sharing: [], amenities: [], sort: "newest",
};

export type RawParams = Record<string, string | string[] | undefined>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

function many<K extends string>(options: Record<K, unknown>, v: string | string[] | undefined): K[] {
  const asked = new Set([v ?? []].flat().join(",").split(","));
  return keys(options).filter((k) => asked.has(k));
}

function budget(v: string | undefined, fallback: number) {
  const n = Number.parseInt(v ?? "", 10);
  return Number.isFinite(n) ? Math.min(BUDGET_MAX, Math.max(BUDGET_MIN, n)) : fallback;
}

/** Reads filters from the URL. Anything unknown is ignored, so old or edited links still work. */
export function parseFilters(p: RawParams): Filters {
  const a = budget(one(p.min), BUDGET_MIN);
  const b = budget(one(p.max), BUDGET_MAX);
  const college = one(p.college);
  const gender = one(p.gender);
  const sort = one(p.sort);
  return {
    type: many(TYPES, p.type),
    min: Math.min(a, b),
    max: Math.max(a, b),
    college: college && /^[a-z0-9-]{1,60}$/.test(college) ? college : null,
    gender: isKey(GENDERS, gender) && gender !== "any" ? gender : null,
    furnishing: many(FURNISHINGS, p.furnishing),
    sharing: many(SHARINGS, p.sharing),
    amenities: many(AMENITIES, p.amenities),
    sort: isKey(SORTS, sort) ? sort : "newest",
  };
}

export function toQuery(f: Filters): string {
  const q = new URLSearchParams();
  if (f.college) q.set("college", f.college);
  if (f.type.length) q.set("type", f.type.join(","));
  if (f.min > BUDGET_MIN) q.set("min", String(f.min));
  if (f.max < BUDGET_MAX) q.set("max", String(f.max));
  if (f.gender) q.set("gender", f.gender);
  if (f.furnishing.length) q.set("furnishing", f.furnishing.join(","));
  if (f.sharing.length) q.set("sharing", f.sharing.join(","));
  if (f.amenities.length) q.set("amenities", f.amenities.join(","));
  if (f.sort !== "newest") q.set("sort", f.sort);
  const s = q.toString().replaceAll("%2C", ",");
  return s ? `?${s}` : "";
}

export const countFilters = (f: Filters) =>
  f.type.length + f.furnishing.length + f.sharing.length + f.amenities.length +
  (f.college ? 1 : 0) + (f.gender ? 1 : 0) + (f.min > BUDGET_MIN || f.max < BUDGET_MAX ? 1 : 0);

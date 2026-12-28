import "server-only";
import { cache } from "react";
import { BUDGET_MAX, BUDGET_MIN, type Filters } from "./filters";
import { publicClient } from "./supabase";
import type { Area, College, Listing, Settings } from "./types";

export const LISTING_SELECT =
  "*, area:areas(name), distances:listing_colleges(distance_km, college:colleges(id, short_name, name, sort_order))";

function check<T>({ data, error }: { data: T | null; error: { message: string } | null }, what: string): T {
  if (error || data === null) throw new Error(`Could not load ${what}: ${error?.message ?? "no data"}`);
  return data;
}

export function normalise(row: unknown): Listing {
  const l = row as Listing;
  l.distances.sort((a, b) => a.college.sort_order - b.college.sort_order);
  return l;
}

export const getSettings = cache(async (): Promise<Settings> => {
  const res = await publicClient()
    .from("settings")
    .select("site_name, whatsapp_number, message_template, general_message, nearby_km")
    .single();
  return check(res, "settings");
});

export const getColleges = cache(async (): Promise<College[]> =>
  check(await publicClient().from("colleges").select("*").order("sort_order").order("short_name"), "colleges"),
);

export const getAreas = cache(async (): Promise<Area[]> =>
  check(await publicClient().from("areas").select("*").order("sort_order").order("name"), "areas"),
);

/** Published and not rented out. */
export async function searchListings(f: Filters, limit: number): Promise<{ listings: Listing[]; total: number }> {
  let collegeId: string | undefined;
  if (f.college) {
    collegeId = (await getColleges()).find((c) => c.slug === f.college)?.id;
    if (!collegeId) return { listings: [], total: 0 };
  }

  let q = publicClient()
    .from("listings")
    .select(collegeId ? `${LISTING_SELECT}, near:listing_colleges!inner(college_id)` : LISTING_SELECT, { count: "exact" })
    .eq("is_published", true)
    .eq("is_available", true);

  if (collegeId) {
    const { nearby_km } = await getSettings();
    q = q.eq("near.college_id", collegeId).lte("near.distance_km", nearby_km);
  }
  if (f.type.length) q = q.in("type", f.type);
  if (f.min > BUDGET_MIN) q = q.gte("rent", f.min);
  if (f.max < BUDGET_MAX) q = q.lte("rent", f.max);
  // A boys' search should also show places open to anyone.
  if (f.gender) q = q.in("gender", [f.gender, "any"]);
  if (f.furnishing.length) q = q.in("furnishing", f.furnishing);
  if (f.sharing.length) q = q.in("sharing", f.sharing);
  if (f.amenities.length) q = q.contains("amenities", f.amenities);

  if (f.sort !== "newest") q = q.order("rent", { ascending: f.sort === "price-low" });
  const res = await q.order("created_at", { ascending: false }).order("id").range(0, limit - 1);
  return { listings: (check(res, "listings") as unknown[]).map(normalise), total: res.count ?? 0 };
}

export const getFeatured = cache(async (): Promise<Listing[]> => {
  const res = await publicClient()
    .from("listings")
    .select(LISTING_SELECT)
    .eq("is_published", true).eq("is_available", true).eq("is_featured", true)
    .order("created_at", { ascending: false })
    .limit(7);
  return (check(res, "featured listings") as unknown[]).map(normalise);
});

export const getListing = cache(async (slug: string): Promise<Listing | null> => {
  const { data, error } = await publicClient()
    .from("listings").select(LISTING_SELECT).eq("is_published", true).eq("slug", slug).maybeSingle();
  if (error) throw new Error(`Could not load listing: ${error.message}`);
  return data ? normalise(data) : null;
});

export async function getListingsByIds(ids: string[]): Promise<Listing[]> {
  if (!ids.length) return [];
  const res = await publicClient({ cached: false })
    .from("listings").select(LISTING_SELECT).eq("is_published", true).in("id", ids);
  return (check(res, "saved listings") as unknown[]).map(normalise);
}

/** Closest matches by type, area and price. */
export async function getSimilar(l: Listing): Promise<Listing[]> {
  const res = await publicClient()
    .from("listings").select(LISTING_SELECT)
    .eq("is_published", true).eq("is_available", true).neq("id", l.id)
    .in("gender", l.gender === "any" ? ["any", "boys", "girls"] : [l.gender, "any"])
    .gte("rent", Math.floor(l.rent * 0.4)).lte("rent", Math.ceil(l.rent * 2))
    .limit(40);
  const score = (o: Listing) =>
    (o.type === l.type ? 0 : 1) + (o.area_id === l.area_id ? 0 : 0.5) + Math.abs(o.rent - l.rent) / l.rent;
  return (check(res, "similar listings") as unknown[]).map(normalise).sort((a, b) => score(a) - score(b)).slice(0, 3);
}

/** Available places near each college, with the lowest rent. */
export async function getCollegeSummaries() {
  const [colleges, { nearby_km }] = await Promise.all([getColleges(), getSettings()]);
  return Promise.all(
    colleges.map(async (college) => {
      const res = await publicClient()
        .from("listings")
        .select("rent, near:listing_colleges!inner(college_id)", { count: "exact" })
        .eq("is_published", true).eq("is_available", true)
        .eq("near.college_id", college.id).lte("near.distance_km", nearby_km)
        .order("rent").limit(1);
      const rows = check(res, "college summary");
      return { college, count: res.count ?? 0, from: rows[0]?.rent ?? null };
    }),
  );
}

export async function getSitemapListings(): Promise<Pick<Listing, "slug" | "updated_at">[]> {
  return check(
    await publicClient().from("listings").select("slug, updated_at").eq("is_published", true)
      .order("updated_at", { ascending: false }).limit(1000),
    "sitemap",
  );
}

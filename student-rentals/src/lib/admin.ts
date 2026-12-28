import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { LISTING_SELECT, normalise } from "./data";
import { sessionClient } from "./supabase";
import type { Listing } from "./types";

export const BUCKET = "listing-photos";

/**
 * Returns a client acting as the admin, or null for anyone else. `getUser` checks the
 * session with Supabase, and the admins table decides who the admin is.
 */
export const getAdmin = cache(async () => {
  const supabase = await sessionClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  const { data: row } = await supabase.from("admins").select("user_id").eq("user_id", data.user.id).maybeSingle();
  return row ? supabase : null;
});

export async function requireAdminPage() {
  const supabase = await getAdmin();
  if (!supabase) redirect("/admin/login");
  return supabase;
}

export async function getAdminListings(): Promise<Listing[]> {
  const supabase = await requireAdminPage();
  const { data, error } = await supabase.from("listings").select(LISTING_SELECT).order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data as unknown[]).map(normalise);
}

export async function getAdminListing(id: string): Promise<Listing | null> {
  const supabase = await requireAdminPage();
  const { data, error } = await supabase.from("listings").select(LISTING_SELECT).eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? normalise(data) : null;
}

/** Short-lived links so the admin can also see photos of drafts. */
export async function getPreviews(paths: string[]): Promise<Record<string, string>> {
  const previews = Object.fromEntries(paths.filter((p) => p.startsWith("/")).map((p) => [p, p]));
  const stored = paths.filter((p) => !p.startsWith("/"));
  if (stored.length) {
    const supabase = await requireAdminPage();
    const { data } = await supabase.storage.from(BUCKET).createSignedUrls(stored, 60 * 60 * 4);
    data?.forEach((d) => d.path && d.signedUrl && (previews[d.path] = d.signedUrl));
  }
  return previews;
}

"use server";

import { randomUUID } from "node:crypto";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { BUCKET, getAdmin } from "@/lib/admin";
import { slugify } from "@/lib/format";
import { PUBLIC_TAG, sessionClient } from "@/lib/supabase";
import {
  MAX_PHOTOS, checkListing, checkSettings, isUuid, type Errors, type ListingForm, type SettingsForm,
} from "@/lib/validation";

export type Result = { ok: true } | { ok: false; message: string; errors?: Errors };

const SIGNED_OUT: Result = { ok: false, message: "You are signed out. Open the login page in a new tab, sign in, then try again." };

function failed(what: string, error: { message: string } | null): Result {
  if (error) console.error(`${what} failed:`, error.message);
  return { ok: false, message: `${what} did not work. Please try again.` };
}

export async function login(_: string | null, form: FormData): Promise<string | null> {
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (!email || !password) return "Enter your email and password.";
  const supabase = await sessionClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    return error.status === 429 ? "Too many tries. Wait a few minutes and try again." : "That email and password do not match.";
  }
  const { data: admin } = await supabase.from("admins").select("user_id").eq("user_id", data.user.id).maybeSingle();
  if (!admin) {
    await supabase.auth.signOut();
    return "That email and password do not match.";
  }
  redirect("/admin");
}

export async function logout() {
  await (await sessionClient()).auth.signOut();
  redirect("/admin/login");
}

/** One-time links for uploading straight to storage. Storage policies check the admin again. */
export async function createUploads(listingId: string, count: number): Promise<{ path: string; url: string }[] | null> {
  const supabase = await getAdmin();
  if (!supabase || !isUuid(listingId) || !Number.isInteger(count) || count < 1 || count > MAX_PHOTOS) return null;
  const uploads = await Promise.all(
    Array.from({ length: count }, async () => {
      const path = `${listingId}/${randomUUID()}.jpg`;
      const { data, error } = await supabase.storage.from(BUCKET).createSignedUploadUrl(path);
      if (error) console.error("Upload link failed:", error.message);
      return data && { path, url: data.signedUrl };
    }),
  );
  return uploads.every((u) => u !== null) ? uploads : null;
}

export async function saveListing(id: string, form: ListingForm): Promise<Result> {
  const supabase = await getAdmin();
  if (!supabase) return SIGNED_OUT;
  if (!isUuid(id)) return failed("Saving", null);
  const checked = checkListing(id, form);
  if (!checked.ok) return { ok: false, message: "Some fields need fixing.", errors: checked.errors };

  const { listing, distances } = checked.data;
  const slug = [slugify(listing.title), id.slice(0, 6)].filter(Boolean).join("-");
  const { error } = await supabase.rpc("save_listing", { p_id: id, p_listing: { ...listing, slug }, p_distances: distances });
  if (error) return failed("Saving", error);

  // Clear out photos that were removed, or uploaded and never saved.
  const { data: files } = await supabase.storage.from(BUCKET).list(id, { limit: 1000 });
  const kept = new Set(listing.photos.map((p) => p.path));
  const unused = (files ?? []).map((f) => `${id}/${f.name}`).filter((p) => !kept.has(p));
  if (unused.length) await supabase.storage.from(BUCKET).remove(unused);

  updateTag(PUBLIC_TAG);
  return { ok: true };
}

const TOGGLES = ["is_available", "is_featured", "is_published"] as const;
export type Toggle = (typeof TOGGLES)[number];

export async function toggleListing(id: string, field: Toggle, value: boolean): Promise<Result> {
  const supabase = await getAdmin();
  if (!supabase) return SIGNED_OUT;
  if (!isUuid(id) || !TOGGLES.includes(field) || typeof value !== "boolean") return failed("Updating", null);

  if (field === "is_published" && value) {
    const { data } = await supabase.from("listings").select("photos").eq("id", id).maybeSingle();
    if (!data?.photos.length) return { ok: false, message: "Add at least one photo before publishing." };
  }
  // A blocked update changes no rows instead of raising an error, so check that one came back.
  const { data, error } = await supabase.from("listings").update({ [field]: value }).eq("id", id).select("id");
  if (error || !data.length) return failed("Updating", error);
  updateTag(PUBLIC_TAG);
  return { ok: true };
}

export async function deleteListing(id: string): Promise<Result> {
  const supabase = await getAdmin();
  if (!supabase) return SIGNED_OUT;
  if (!isUuid(id)) return failed("Deleting", null);
  const { data, error } = await supabase.from("listings").delete().eq("id", id).select("id");
  if (error || !data.length) return failed("Deleting", error);

  const { data: files } = await supabase.storage.from(BUCKET).list(id, { limit: 1000 });
  if (files?.length) await supabase.storage.from(BUCKET).remove(files.map((f) => `${id}/${f.name}`));
  updateTag(PUBLIC_TAG);
  return { ok: true };
}

export async function saveSettings(form: SettingsForm): Promise<Result> {
  const supabase = await getAdmin();
  if (!supabase) return SIGNED_OUT;
  const checked = checkSettings(form);
  if (!checked.ok) return { ok: false, message: "Some fields need fixing.", errors: checked.errors };
  const { data, error } = await supabase.from("settings").update(checked.data).eq("id", true).select("id");
  if (error || !data.length) return failed("Saving", error);
  updateTag(PUBLIC_TAG);
  return { ok: true };
}

export async function addCollege(shortName: string, fullName: string): Promise<Result> {
  const supabase = await getAdmin();
  if (!supabase) return SIGNED_OUT;
  const short_name = String(shortName).trim();
  const name = String(fullName).trim() || short_name;
  const slug = slugify(short_name);
  if (!slug || short_name.length > 20 || name.length > 120) return { ok: false, message: "Enter a short name of up to 20 letters or numbers." };
  const { error } = await supabase.from("colleges").insert({ slug, short_name, name, sort_order: Math.floor(Date.now() / 1000) });
  if (error?.code === "23505") return { ok: false, message: `${short_name} is already on the list.` };
  if (error) return failed("Adding", error);
  updateTag(PUBLIC_TAG);
  return { ok: true };
}

export async function addArea(areaName: string): Promise<Result> {
  const supabase = await getAdmin();
  if (!supabase) return SIGNED_OUT;
  const name = String(areaName).trim();
  if (!name || name.length > 80) return { ok: false, message: "Enter an area name of up to 80 characters." };
  const { error } = await supabase.from("areas").insert({ name, sort_order: Math.floor(Date.now() / 1000) });
  if (error?.code === "23505") return { ok: false, message: `${name} is already on the list.` };
  if (error) return failed("Adding", error);
  updateTag(PUBLIC_TAG);
  return { ok: true };
}

export async function renamePlace(table: "colleges" | "areas", id: string, form: { name: string; short_name?: string }): Promise<Result> {
  const supabase = await getAdmin();
  if (!supabase) return SIGNED_OUT;
  const name = String(form?.name ?? "").trim();
  const short_name = String(form?.short_name ?? "").trim();
  if (!isUuid(id) || (table !== "colleges" && table !== "areas")) return failed("Saving", null);
  if (!name || name.length > (table === "areas" ? 80 : 120) || (table === "colleges" && (!short_name || short_name.length > 20)))
    return { ok: false, message: "Names cannot be empty or too long." };
  const { data, error } = await supabase.from(table).update(table === "colleges" ? { name, short_name } : { name }).eq("id", id).select("id");
  if (error?.code === "23505") return { ok: false, message: `${name} is already on the list.` };
  if (error || !data.length) return failed("Saving", error);
  updateTag(PUBLIC_TAG);
  return { ok: true };
}

export async function removePlace(table: "colleges" | "areas", id: string): Promise<Result> {
  const supabase = await getAdmin();
  if (!supabase) return SIGNED_OUT;
  if (!isUuid(id) || (table !== "colleges" && table !== "areas")) return failed("Removing", null);
  const { data, error } = await supabase.from(table).delete().eq("id", id).select("id");
  if (error?.code === "23503") return { ok: false, message: "Some listings still use this area. Move them to another area first." };
  if (error || !data.length) return failed("Removing", error);
  updateTag(PUBLIC_TAG);
  return { ok: true };
}

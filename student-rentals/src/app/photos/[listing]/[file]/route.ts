import { supabaseKey, supabaseUrl } from "@/lib/env";
import { PHOTO_FILE, isUuid } from "@/lib/validation";

/**
 * Serves photos from the private bucket as a signed-out visitor, so storage policies
 * decide what is visible. Photos of draft listings return 404.
 */
export async function GET(_: Request, { params }: RouteContext<"/photos/[listing]/[file]">) {
  const { listing, file } = await params;
  if (!isUuid(listing) || !PHOTO_FILE.test(file)) return new Response("Not found", { status: 404 });

  const res = await fetch(`${supabaseUrl()}/storage/v1/object/authenticated/listing-photos/${listing}/${file}`, {
    headers: { apikey: supabaseKey() },
    cache: "no-store",
  });
  if (!res.ok || !res.body) {
    return new Response("Not found", { status: res.status >= 500 ? 502 : 404, headers: { "Cache-Control": "no-store" } });
  }
  return new Response(res.body, {
    headers: {
      "Content-Type": "image/jpeg",
      // File names are random and never reused, so a photo at a given address cannot change.
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}

import { getListingsByIds } from "@/lib/data";
import { isUuid } from "@/lib/validation";

/** Published listings for the Saved page. */
export async function GET(request: Request) {
  const ids = (new URL(request.url).searchParams.get("ids") ?? "").split(",").filter(isUuid).slice(0, 100);
  try {
    return Response.json(await getListingsByIds(ids), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error(error);
    return Response.json({ error: "Could not load listings" }, { status: 502 });
  }
}

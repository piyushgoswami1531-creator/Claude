import { notFound } from "next/navigation";
import { ListingEditor } from "@/components/admin/listing-editor";
import { getAdminListing, getPreviews } from "@/lib/admin";
import { getAreas, getColleges } from "@/lib/data";
import { isUuid } from "@/lib/validation";

export default async function EditListing({ params }: PageProps<"/admin/listings/[id]">) {
  const { id } = await params;
  const listing = isUuid(id) ? await getAdminListing(id) : null;
  if (!listing) notFound();
  const [areas, colleges, previews] = await Promise.all([getAreas(), getColleges(), getPreviews(listing.photos.map((p) => p.path))]);
  return <ListingEditor id={id} listing={listing} areas={areas} colleges={colleges} previews={previews} />;
}

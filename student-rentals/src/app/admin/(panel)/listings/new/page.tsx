import { randomUUID } from "node:crypto";
import { ListingEditor } from "@/components/admin/listing-editor";
import { requireAdminPage } from "@/lib/admin";
import { getAreas, getColleges } from "@/lib/data";

export default async function NewListing() {
  await requireAdminPage();
  const [areas, colleges] = await Promise.all([getAreas(), getColleges()]);
  return <ListingEditor id={randomUUID()} areas={areas} colleges={colleges} previews={{}} />;
}

import { PlusIcon } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { ListingRow } from "@/components/admin/listing-row";
import { getAdminListings, getPreviews } from "@/lib/admin";

export default async function AdminHome() {
  const listings = await getAdminListings();
  const previews = await getPreviews(listings.flatMap((l) => l.photos.slice(0, 1).map((p) => p.path)));
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold tracking-tight">Listings ({listings.length})</h1>
        <Link href="/admin/listings/new" className="btn btn-primary"><PlusIcon size={18} weight="bold" aria-hidden /> Add listing</Link>
      </div>
      {listings.length ? (
        <ul className="mt-6 grid grid-cols-1 gap-3">
          {listings.map((l) => <ListingRow key={l.id} listing={l} cover={l.photos[0] && previews[l.photos[0].path]} />)}
        </ul>
      ) : (
        <p className="mt-6 rounded-card border border-line bg-surface px-6 py-12 text-muted">No listings yet. Add your first one to get started.</p>
      )}
    </>
  );
}

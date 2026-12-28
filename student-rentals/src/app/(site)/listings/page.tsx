import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { FilterLayout } from "@/components/filters";
import { CARD_GRID, CardSkeletons, ListingCard } from "@/components/listing-card";
import { getColleges, getSettings, searchListings } from "@/lib/data";
import { NO_FILTERS, PAGE_SIZE, countFilters, parseFilters, toQuery, type Filters } from "@/lib/filters";

export async function generateMetadata({ searchParams }: PageProps<"/listings">): Promise<Metadata> {
  const f = parseFilters(await searchParams);
  const college = f.college && (await getColleges()).find((c) => c.slug === f.college);
  return {
    title: college ? `Places to stay near ${college.name}, Kharar` : "PGs, rooms and flats in Kharar",
    // Filter combinations are endless. Only the main page and the college pages should be indexed.
    alternates: { canonical: college ? `/listings?college=${college.slug}` : "/listings" },
  };
}

export default async function ListingsPage({ searchParams }: PageProps<"/listings">) {
  const params = await searchParams;
  const filters = parseFilters(params);
  const show = Math.min(480, Math.max(PAGE_SIZE, Number.parseInt(String(params.show), 10) || PAGE_SIZE));
  const colleges = await getColleges();
  const college = colleges.find((c) => c.slug === filters.college);

  return (
    <div className="wrap pt-8 lg:pt-12">
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
        {college ? `Places near ${college.short_name}` : "Places in Kharar"}
      </h1>
      <FilterLayout filters={filters} colleges={colleges}>
        <Suspense fallback={<CardSkeletons />}>
          <Results filters={filters} show={show} />
        </Suspense>
      </FilterLayout>
    </div>
  );
}

async function Results({ filters, show }: { filters: Filters; show: number }) {
  const [{ listings, total }, settings] = await Promise.all([searchListings(filters, show), getSettings()]);

  if (!total) {
    const filtered = countFilters(filters) > 0;
    return (
      <div role="status" className="rounded-card border border-line bg-surface px-6 py-14 sm:px-10">
        <h2 className="text-2xl font-bold tracking-tight">{filtered ? "No places match these filters" : "No places listed yet"}</h2>
        <p className="mt-2 max-w-md text-muted">
          {filtered ? "Try a higher budget or fewer amenities." : "New places are added often. Check back soon."}
        </p>
        {filtered && (
          <Link href={`/listings${toQuery({ ...NO_FILTERS, sort: filters.sort })}`} className="btn btn-primary mt-6">Clear filters</Link>
        )}
      </div>
    );
  }

  const query = toQuery(filters);
  return (
    <>
      <p role="status" className="mb-5 text-muted">{total === 1 ? "1 place" : `${total} places`}</p>
      <ul className={`${CARD_GRID} xl:grid-cols-3`}>
        {listings.map((l, i) => (
          <li key={l.id}><ListingCard listing={l} settings={settings} priority={i < 2} /></li>
        ))}
      </ul>
      {total > listings.length && show < 480 && (
        <div className="mt-12 text-center">
          <Link href={`/listings${query}${query ? "&" : "?"}show=${show + PAGE_SIZE}`} scroll={false} className="btn btn-quiet">Show more</Link>
        </div>
      )}
    </>
  );
}

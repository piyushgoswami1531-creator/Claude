import { ArrowRightIcon, MagnifyingGlassIcon } from "@phosphor-icons/react/dist/ssr";
import Image from "next/image";
import Link from "next/link";
import { InstallApp } from "@/components/install-app";
import { ListingCard } from "@/components/listing-card";
import { getColleges, getCollegeSummaries, getFeatured, getSettings } from "@/lib/data";
import { rupees } from "@/lib/format";
import { TYPES, keys } from "@/lib/options";
import { photoAlt, photoSrc } from "@/lib/photos";

const BUDGETS = [5000, 8000, 12000, 20000, 30000];

export default async function Home() {
  const [settings, colleges, featured, summaries] = await Promise.all([
    getSettings(), getColleges(), getFeatured(), getCollegeSummaries(),
  ]);
  const lead = featured.find((l) => l.photos.length > 0);
  const rest = featured.filter((l) => l !== lead);

  return (
    <>
      <section className="wrap grid grid-cols-1 items-center gap-8 pt-8 sm:pt-12 lg:grid-cols-[1fr_1.15fr] lg:gap-14 lg:pt-16">
        <div>
          <h1 className="text-[2.6rem] leading-[1.03] font-bold tracking-[-0.035em] sm:text-6xl">
            Find a place near your college
          </h1>
          <p className="mt-4 max-w-md text-lg text-muted">
            PGs, rooms and flats around Kharar. See the rent, then ask on WhatsApp.
          </p>
          <form action="/listings" className="mt-7 grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label htmlFor="h-college" className="label">College</label>
              <select id="h-college" name="college" className="field" defaultValue="">
                <option value="">Any college</option>
                {colleges.map((c) => (
                  <option key={c.id} value={c.slug}>{c.short_name === c.name ? c.name : `${c.short_name}, ${c.name}`}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="h-type" className="label">Type</label>
              <select id="h-type" name="type" className="field" defaultValue="">
                <option value="">Any type</option>
                {keys(TYPES).map((t) => <option key={t} value={t}>{TYPES[t]}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="h-max" className="label">Max budget</label>
              <select id="h-max" name="max" className="field" defaultValue="">
                <option value="">Any budget</option>
                {BUDGETS.map((b) => <option key={b} value={b}>{rupees(b)}</option>)}
              </select>
            </div>
            <button className="btn btn-primary col-span-2 min-h-12">
              <MagnifyingGlassIcon size={20} weight="bold" aria-hidden /> Search places
            </button>
          </form>
        </div>

        {lead && (
          <Link href={`/listings/${lead.slug}`} className="group block">
            <span className="relative block aspect-4/3 overflow-hidden rounded-card bg-line lg:aspect-5/4">
              <Image
                src={photoSrc(lead.photos[0])}
                alt={photoAlt(lead)}
                fill
                priority
                sizes="(min-width: 1024px) 640px, 100vw"
                className="object-cover transition-transform duration-500 ease-out-soft group-hover:scale-[1.02]"
              />
            </span>
            <span className="mt-3 flex items-baseline justify-between gap-4">
              <span className="min-w-0 truncate font-semibold">{lead.title}, {lead.area.name}</span>
              <span className="shrink-0 tabular-nums">{rupees(lead.rent)}/month</span>
            </span>
          </Link>
        )}
      </section>

      {rest.length > 0 && (
        <section aria-labelledby="featured" className="mt-20 lg:mt-28">
          <div className="wrap flex items-center justify-between gap-4">
            <h2 id="featured" className="text-3xl font-bold tracking-tight">Featured places</h2>
            <Link href="/listings" className="flex min-h-11 shrink-0 items-center gap-1.5 font-semibold text-accent underline-offset-4 hover:underline">
              See all <ArrowRightIcon size={18} weight="bold" aria-hidden />
            </Link>
          </div>
          <ul className="wrap no-scrollbar mt-6 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto pb-2 sm:scroll-px-6 lg:grid lg:grid-cols-3 lg:gap-x-6 lg:gap-y-10 lg:overflow-visible">
            {rest.map((l) => (
              <li key={l.id} className="w-[82%] shrink-0 snap-start sm:w-[46%] lg:w-auto">
                <ListingCard listing={l} settings={settings} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {summaries.length > 0 && (
        <section aria-labelledby="colleges" className="wrap mt-20 lg:mt-28">
          <h2 id="colleges" className="text-3xl font-bold tracking-tight">Browse by college</h2>
          <ul className="mt-6 divide-y divide-line border-y border-line">
            {summaries.map(({ college, count, from }) => (
              <li key={college.id}>
                <Link href={`/listings?college=${college.slug}`} className="group flex items-center justify-between gap-4 py-6 transition-colors hover:text-accent">
                  <span className="min-w-0">
                    <span className="block text-4xl font-bold tracking-tight sm:text-5xl">{college.short_name}</span>
                    {college.name !== college.short_name && <span className="mt-1 block text-muted">{college.name}</span>}
                  </span>
                  <span className="flex shrink-0 items-center gap-4 text-right">
                    <span>
                      <span className="block font-semibold">{count === 1 ? "1 place" : `${count} places`}</span>
                      {from !== null && <span className="block text-muted tabular-nums">from {rupees(from)}</span>}
                    </span>
                    <ArrowRightIcon size={22} aria-hidden className="transition-transform duration-300 group-hover:translate-x-1" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <InstallApp siteName={settings.site_name} />
    </>
  );
}

import { CheckIcon, MapPinIcon, WhatsappLogoIcon } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Gallery } from "@/components/gallery";
import { ListingCard } from "@/components/listing-card";
import { SaveButton } from "@/components/save-button";
import { getListing, getSettings, getSimilar } from "@/lib/data";
import { siteUrl } from "@/lib/env";
import { km, longDate, rupees, todayInIndia } from "@/lib/format";
import { AMENITIES, FURNISHINGS, GENDERS, SHARINGS, TYPES } from "@/lib/options";
import { photoAlt, photoSrc } from "@/lib/photos";
import { listingWaLink } from "@/lib/whatsapp";

// Built on the first visit, then served from cache until an admin saves a change.
export const revalidate = 300;
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: PageProps<"/listings/[slug]">): Promise<Metadata> {
  const l = await getListing((await params).slug);
  if (!l) return { title: "Place not found" };
  const title = `${l.title}, ${l.area.name}: ${rupees(l.rent)}/month`;
  const near = l.distances.map((d) => `${km(d.distance_km)} from ${d.college.short_name}`).join(", ");
  const description = [`${TYPES[l.type]} in ${l.area.name}, Kharar.`, near && `${near}.`, `Deposit ${rupees(l.deposit)}.`]
    .filter(Boolean).join(" ");
  const cover = l.photos[0];
  // WhatsApp ignores large images, so previews use a 1200px version rather than the original.
  const image = cover && {
    url: `/_next/image?url=${encodeURIComponent(photoSrc(cover))}&w=1200&q=75`,
    width: Math.min(1200, cover.width),
    height: Math.round((cover.height * Math.min(1200, cover.width)) / cover.width),
    alt: photoAlt(l),
  };
  return {
    title,
    description,
    alternates: { canonical: `/listings/${l.slug}` },
    openGraph: { type: "website", title, description, url: `/listings/${l.slug}`, images: image ? [image] : [] },
    twitter: { card: "summary_large_image", title, description, images: image ? [image.url] : [] },
  };
}

export default async function ListingPage({ params }: PageProps<"/listings/[slug]">) {
  const l = await getListing((await params).slug);
  if (!l) notFound();
  const [settings, similar] = await Promise.all([getSettings(), getSimilar(l)]);
  const wa = listingWaLink(settings, l);
  const rules = l.house_rules.split("\n").map((r) => r.trim()).filter(Boolean);
  const availability = !l.is_available
    ? "Rented out"
    : l.available_from && l.available_from > todayInIndia()
      ? `Available from ${longDate(l.available_from)}`
      : "Available now";
  const facts: [string, string][] = [
    ["Type", TYPES[l.type]],
    ["For", GENDERS[l.gender]],
    ["Sharing", l.sharing ? SHARINGS[l.sharing] : "Whole place"],
    ["Furnishing", FURNISHINGS[l.furnishing]],
  ];
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: l.title,
    description: l.description || undefined,
    image: l.photos.map((p) => `${siteUrl}${photoSrc(p)}`),
    offers: {
      "@type": "Offer",
      price: l.rent,
      priceCurrency: "INR",
      availability: `https://schema.org/${l.is_available ? "InStock" : "OutOfStock"}`,
      url: `${siteUrl}/listings/${l.slug}`,
    },
  };

  const contact = wa && (
    <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-primary min-h-12">
      <WhatsappLogoIcon size={22} aria-hidden /> {l.is_available ? "Ask on WhatsApp" : "Ask for similar"}
    </a>
  );

  return (
    <div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <div className="mx-auto w-full max-w-[1240px] sm:px-6 sm:pt-8 lg:grid lg:grid-cols-[1fr_21rem] lg:gap-14 lg:px-8">
        <div className="min-w-0">
          <Gallery photos={l.photos} title={l.title} />

          <div className="px-4 sm:px-0">
            <h1 className="mt-6 text-3xl leading-tight font-bold tracking-tight sm:text-4xl">{l.title}</h1>
            <p className="mt-2 text-lg text-muted">{l.area.name}, Kharar</p>

            <div className="mt-6 lg:hidden"><Price listing={l} availability={availability} /></div>

            <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-4">
              {facts.map(([k, v]) => (
                <div key={k}><dt className="text-sm text-muted">{k}</dt><dd className="mt-0.5 font-semibold">{v}</dd></div>
              ))}
            </dl>

            {l.description && <p className="mt-8 max-w-[65ch] text-lg leading-relaxed whitespace-pre-line">{l.description}</p>}

            {l.distances.length > 0 && (
              <Block title="Distance to colleges">
                <ul className="grid gap-3 sm:grid-cols-3">
                  {l.distances.map((d) => (
                    <li key={d.college.id} className="rounded-card bg-accent-soft p-4 max-sm:flex max-sm:items-baseline max-sm:justify-between">
                      <span className="block text-2xl font-bold tracking-tight tabular-nums">{km(d.distance_km)}</span>
                      <span className="block text-muted max-sm:order-first" title={d.college.name}>{d.college.short_name}</span>
                    </li>
                  ))}
                </ul>
              </Block>
            )}

            {l.amenities.length > 0 && (
              <Block title="Amenities">
                <ul className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3">
                  {l.amenities.map((a) => (
                    <li key={a} className="flex items-center gap-2.5">
                      <CheckIcon size={18} weight="bold" aria-hidden className="shrink-0 text-accent" /> {AMENITIES[a] ?? a}
                    </li>
                  ))}
                </ul>
              </Block>
            )}

            {rules.length > 0 && (
              <Block title="House rules">
                <ul className="grid max-w-[65ch] list-disc gap-2 pl-5 marker:text-muted">{rules.map((r, i) => <li key={i}>{r}</li>)}</ul>
              </Block>
            )}

            {l.map_url && (
              <Block title="Location">
                <a href={l.map_url} target="_blank" rel="noopener noreferrer" className="btn btn-quiet">
                  <MapPinIcon size={20} aria-hidden /> Open in Maps
                </a>
              </Block>
            )}
          </div>
        </div>

        <aside aria-label="Price and contact" className="hidden lg:block">
          <div className="sticky top-24 grid gap-6 rounded-card border border-line bg-surface p-6">
            <Price listing={l} availability={availability} />
            <div className="grid gap-3">
              {contact}
              <SaveButton id={l.id} title={l.title} withText />
            </div>
          </div>
        </aside>
      </div>

      {similar.length > 0 && (
        <section aria-labelledby="similar" className="wrap mt-20">
          <h2 id="similar" className="text-3xl font-bold tracking-tight">Similar places</h2>
          <ul className="mt-6 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {similar.map((s) => <li key={s.id}><ListingCard listing={s} settings={settings} /></li>)}
          </ul>
        </section>
      )}

      <div className="wrap mt-12">
        <Link href="/listings" className="font-semibold text-accent underline-offset-4 hover:underline">See all places</Link>
      </div>

      <div className="contact-bar fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">
        <div className="wrap flex h-19 items-center justify-between gap-3">
          <p className="min-w-0 leading-tight tabular-nums">
            <span className="block text-xl font-bold tracking-tight">{rupees(l.rent)}</span>
            <span className="text-sm text-muted">per month</span>
          </p>
          <div className="flex items-center gap-2">
            <SaveButton id={l.id} title={l.title} />
            {contact}
          </div>
        </div>
      </div>
    </div>
  );
}

function Price({ listing: l, availability }: { listing: { rent: number; deposit: number; is_available: boolean }; availability: string }) {
  return (
    <div>
      <p className="text-4xl font-bold tracking-tight tabular-nums">
        {rupees(l.rent)}<span className="text-lg font-normal tracking-normal text-muted">/month</span>
      </p>
      <p className="mt-1.5 text-muted tabular-nums">{l.deposit ? `${rupees(l.deposit)} deposit` : "No deposit"}</p>
      <p className={`mt-1.5 font-semibold ${l.is_available ? "text-accent" : "text-danger"}`}>{availability}</p>
    </div>
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-10 border-t border-line pt-8">
      <h2 className="mb-4 text-xl font-bold tracking-tight">{title}</h2>
      {children}
    </section>
  );
}

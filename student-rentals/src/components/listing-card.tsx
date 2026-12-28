import { WhatsappLogoIcon } from "@phosphor-icons/react/dist/ssr";
import Image from "next/image";
import Link from "next/link";
import { km, rupees } from "@/lib/format";
import { GENDERS, SHARINGS, TYPES } from "@/lib/options";
import { photoAlt, photoSrc } from "@/lib/photos";
import type { Listing, Settings } from "@/lib/types";
import { listingWaLink } from "@/lib/whatsapp";
import { SaveButton } from "./save-button";

export function ListingCard({ listing: l, settings, priority = false }: { listing: Listing; settings: Settings; priority?: boolean }) {
  const cover = l.photos[0];
  const wa = listingWaLink(settings, l);
  const nearest = [...l.distances].sort((a, b) => a.distance_km - b.distance_km)[0];
  const facts = [
    TYPES[l.type],
    l.sharing ? `${SHARINGS[l.sharing]} sharing` : null,
    l.gender === "any" ? null : `${GENDERS[l.gender]} only`,
  ].filter(Boolean);

  return (
    <article className="group relative flex flex-col">
      <div className="relative aspect-4/3 overflow-hidden rounded-card bg-line">
        {cover ? (
          <Image
            src={photoSrc(cover)}
            alt={photoAlt(l)}
            fill
            sizes="(min-width: 1024px) 380px, (min-width: 640px) 50vw, 100vw"
            priority={priority}
            className="object-cover transition-transform duration-500 ease-out-soft group-hover:scale-[1.03]"
          />
        ) : (
          <p className="grid h-full place-items-center text-muted">No photos yet</p>
        )}
        <div className="absolute top-3 right-3 z-10">
          <SaveButton id={l.id} title={l.title} />
        </div>
      </div>

      <div className="flex items-start justify-between gap-3 pt-3.5">
        <div className="min-w-0">
          <p className="text-xl font-bold tracking-tight tabular-nums">
            {rupees(l.rent)}<span className="text-base font-normal text-muted">/month</span>
          </p>
          <h3 className="mt-0.5 truncate font-semibold">
            <Link href={`/listings/${l.slug}`} className="after:absolute after:inset-0 after:rounded-card focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-accent">
              {l.title}
            </Link>
          </h3>
          <p className="mt-1 text-muted">
            {l.area.name}{nearest && `, ${km(nearest.distance_km)} from ${nearest.college.short_name}`}
          </p>
          <p className="text-muted">{l.is_available ? facts.join(", ") : <strong className="text-danger">Rented out</strong>}</p>
        </div>
        {wa && (
          <a
            href={wa}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Ask about ${l.title} on WhatsApp`}
            className="relative z-10 grid size-11 shrink-0 place-items-center rounded-full bg-accent-soft text-accent transition duration-200 hover:bg-accent hover:text-white active:scale-90"
          >
            <WhatsappLogoIcon size={24} aria-hidden />
          </a>
        )}
      </div>
    </article>
  );
}

export const CARD_GRID = "grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2";

export function CardSkeletons({ count = 6, className = `${CARD_GRID} xl:grid-cols-3` }) {
  return (
    <div role="status" className={className}>
      <span className="sr-only">Loading places</span>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} aria-hidden>
          <div className="skeleton aspect-4/3" />
          <div className="skeleton mt-4 h-6 w-32 rounded-field" />
          <div className="skeleton mt-2.5 h-4 w-4/5 rounded-field" />
          <div className="skeleton mt-2.5 h-4 w-3/5 rounded-field" />
        </div>
      ))}
    </div>
  );
}

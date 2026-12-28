"use client";

import { CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { photoAlt, photoSrc } from "@/lib/photos";
import type { Photo } from "@/lib/types";

/** Native scroll-snap, so swiping feels right on every phone and still works before scripts load. */
export function Gallery({ photos, title }: { photos: Photo[]; title: string }) {
  const track = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(0);
  const many = photos.length > 1;

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(Number((e.target as HTMLElement).dataset.index))),
      { root: el, threshold: 0.6 },
    );
    Array.from(el.children).forEach((c) => io.observe(c));
    return () => io.disconnect();
  }, []);

  const go = (i: number) => {
    const el = track.current;
    el?.scrollTo({ left: i * el.clientWidth, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  if (!photos.length) {
    return <p className="grid aspect-4/3 place-items-center bg-line text-muted sm:rounded-card">No photos yet</p>;
  }

  return (
    <section aria-label="Photos" aria-roledescription="carousel">
      <div className="relative">
        <ul
          ref={track}
          tabIndex={many ? 0 : undefined}
          aria-label={many ? "Swipe or use the arrow keys to see more photos" : undefined}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
              e.preventDefault();
              go(Math.min(photos.length - 1, Math.max(0, active + (e.key === "ArrowRight" ? 1 : -1))));
            }
          }}
          className="no-scrollbar flex aspect-4/3 snap-x snap-mandatory overflow-x-auto bg-line sm:rounded-card lg:aspect-3/2"
        >
          {photos.map((p, i) => (
            <li key={p.path} data-index={i} className="relative h-full w-full shrink-0 snap-center snap-always">
              <Image src={photoSrc(p)} alt={photoAlt({ title }, i)} fill priority={i === 0} sizes="(min-width: 1024px) 800px, 100vw" className="object-cover" />
            </li>
          ))}
        </ul>
        {many && (
          <>
            <Arrow label="Previous photo" className="left-4" disabled={active === 0} onClick={() => go(active - 1)}><CaretLeftIcon size={22} weight="bold" aria-hidden /></Arrow>
            <Arrow label="Next photo" className="right-4" disabled={active === photos.length - 1} onClick={() => go(active + 1)}><CaretRightIcon size={22} weight="bold" aria-hidden /></Arrow>
          </>
        )}
      </div>

      {many && (
        <div className="flex items-center gap-4 px-4 pt-3 sm:px-0">
          <ul className="no-scrollbar -m-1 hidden flex-1 gap-2 overflow-x-auto p-1 sm:flex">
            {photos.map((p, i) => (
              <li key={p.path} className="shrink-0">
                <button type="button" aria-label={`Show photo ${i + 1}`} aria-current={i === active} onClick={() => go(i)}
                  className="relative block h-14 w-19 overflow-hidden rounded-field opacity-60 transition-opacity hover:opacity-100 aria-[current=true]:opacity-100 aria-[current=true]:outline-2 aria-[current=true]:outline-accent">
                  <Image src={photoSrc(p)} alt="" fill sizes="76px" className="object-cover" />
                </button>
              </li>
            ))}
          </ul>
          <p aria-live="polite" className="text-sm text-muted tabular-nums">Photo {active + 1} of {photos.length}</p>
        </div>
      )}
    </section>
  );
}

function Arrow({ label, className, ...props }: { label: string } & React.ComponentProps<"button">) {
  return (
    <button type="button" aria-label={label} {...props}
      className={`absolute top-1/2 z-10 hidden size-11 -translate-y-1/2 place-items-center rounded-full bg-surface transition hover:text-accent disabled:invisible md:grid ${className}`} />
  );
}

"use client";

import Link from "next/link";
import { useOptimistic, useRef, useState, useTransition } from "react";
import { deleteListing, toggleListing, type Toggle } from "@/app/admin/actions";
import { rupees } from "@/lib/format";
import { TYPES } from "@/lib/options";
import type { Listing } from "@/lib/types";

const SWITCHES: [Toggle, string][] = [["is_published", "Published"], ["is_available", "Available"], ["is_featured", "Featured"]];

export function ListingRow({ listing, cover }: { listing: Listing; cover?: string }) {
  const [l, setOptimistic] = useOptimistic(listing, (old, patch: Partial<Listing>) => ({ ...old, ...patch }));
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);

  const toggle = (field: Toggle, value: boolean) =>
    startTransition(async () => {
      setOptimistic({ [field]: value });
      const res = await toggleListing(l.id, field, value);
      setError(res.ok ? "" : res.message);
    });

  const remove = () =>
    startTransition(async () => {
      const res = await deleteListing(l.id);
      dialog.current?.close();
      setError(res.ok ? "" : res.message);
    });

  return (
    <li className="rounded-card border border-line bg-surface p-3 sm:p-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:gap-5">
        <div className="flex min-w-0 flex-1 items-center gap-4">
          {cover ? (
            // eslint-disable-next-line @next/next/no-img-element -- signed preview links must not be cached by the optimiser
            <img src={cover} alt="" className="h-16 w-20 shrink-0 rounded-field object-cover" />
          ) : (
            <div className="grid h-16 w-20 shrink-0 place-items-center rounded-field bg-line text-xs text-muted">No photo</div>
          )}
          <div className="min-w-0">
            <Link href={`/admin/listings/${l.id}`} className="block truncate font-semibold hover:text-accent">{l.title}</Link>
            <p className="truncate text-sm text-muted tabular-nums">{rupees(l.rent)}, {TYPES[l.type]}, {l.area.name}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-x-5">
          {SWITCHES.map(([field, label]) => (
            <label key={field} className="flex min-h-11 items-center gap-2">
              <input type="checkbox" className="size-5 accent-accent" checked={l[field]} onChange={(e) => toggle(field, e.target.checked)} />
              {label}
            </label>
          ))}
        </div>
        <div className="flex gap-2">
          <Link href={`/admin/listings/${l.id}`} className="btn btn-quiet flex-1">Edit</Link>
          <button type="button" className="btn btn-quiet flex-1 text-danger" onClick={() => dialog.current?.showModal()}>Delete</button>
        </div>
      </div>
      <p role="alert" className="error empty:hidden">{error}</p>

      <dialog ref={dialog} aria-labelledby={`delete-${l.id}`} className="w-[calc(100%-2rem)] max-w-md rounded-card bg-surface p-6">
        <h2 id={`delete-${l.id}`} className="text-xl font-bold">Delete this listing?</h2>
        <p className="mt-2 text-muted">{l.title} and its photos will be gone for good. To hide it for now, turn off Published instead.</p>
        <div className="mt-6 flex justify-end gap-3">
          <button type="button" className="btn btn-quiet" onClick={() => dialog.current?.close()}>Keep it</button>
          <button type="button" className="btn bg-danger text-white" disabled={pending} onClick={remove}>{pending ? "Deleting" : "Delete"}</button>
        </div>
      </dialog>
    </li>
  );
}

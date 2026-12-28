"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import type { Listing, Settings } from "@/lib/types";
import { CardSkeletons, ListingCard } from "./listing-card";
import { removeSaved, useSaved } from "./saved-store";

const never = () => () => {};

export function SavedList({ settings }: { settings: Settings }) {
  const ids = useSaved();
  const hydrated = useSyncExternalStore(never, () => true, () => false);
  const [listings, setListings] = useState<Listing[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const known = new Map(listings?.map((l) => [l.id, l]));
  const missing = ids.filter((id) => !known.has(id)).join(",");

  useEffect(() => {
    if (!missing) return;
    const abort = new AbortController();
    const asked = missing.split(",");
    fetch(`/api/listings?ids=${missing}`, { signal: abort.signal })
      .then((r) => (r.ok ? (r.json() as Promise<Listing[]>) : Promise.reject(new Error(String(r.status)))))
      .then((found) => {
        setFailed(false);
        setListings((old) => [...(old ?? []), ...found]);
        // Places that were taken down leave the list quietly.
        removeSaved(asked.filter((id) => !found.some((l) => l.id === id)));
      })
      .catch(() => !abort.signal.aborted && setFailed(true));
    return () => abort.abort();
  }, [missing, attempt]);

  if (!hydrated) return <CardSkeletons count={3} className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3" />;

  if (!ids.length) {
    return (
      <div className="rounded-card border border-line bg-surface px-6 py-14 sm:px-10">
        <h2 className="text-2xl font-bold tracking-tight">Nothing saved yet</h2>
        <p className="mt-2 max-w-md text-muted">Tap the heart on any place to compare it here later.</p>
        <Link href="/listings" className="btn btn-primary mt-6">Find a place</Link>
      </div>
    );
  }

  if (missing && failed) {
    return (
      <div role="alert" className="rounded-card border border-line bg-surface px-6 py-14 sm:px-10">
        <h2 className="text-2xl font-bold tracking-tight">Saved places did not load</h2>
        <p className="mt-2 text-muted">Your list is safe. Check your connection and try again.</p>
        <button type="button" className="btn btn-primary mt-6" onClick={() => { setFailed(false); setAttempt((n) => n + 1); }}>Try again</button>
      </div>
    );
  }

  if (missing) return <CardSkeletons count={Math.min(6, ids.length)} className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3" />;

  return (
    <ul className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
      {ids.map((id) => known.get(id)).filter((l) => l !== undefined).map((l) => (
        <li key={l.id}><ListingCard listing={l} settings={settings} /></li>
      ))}
    </ul>
  );
}

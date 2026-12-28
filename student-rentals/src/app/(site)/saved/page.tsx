import type { Metadata } from "next";
import { SavedList } from "@/components/saved-list";
import { getSettings } from "@/lib/data";

export const metadata: Metadata = { title: "Saved places", robots: { index: false } };

export default async function SavedPage() {
  return (
    <div className="wrap pt-8 lg:pt-12">
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Saved places</h1>
      <p className="mt-2 mb-8 text-muted">Kept on this device only.</p>
      <SavedList settings={await getSettings()} />
    </div>
  );
}

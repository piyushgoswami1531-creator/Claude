"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="wrap py-20 sm:py-28">
      <h1 className="text-4xl font-bold tracking-tight">This page did not load</h1>
      <p className="mt-4 max-w-md text-lg text-muted">Check your connection and try again.</p>
      <button type="button" className="btn btn-primary mt-8" onClick={reset}>Try again</button>
    </div>
  );
}

"use client";

import { SlidersHorizontalIcon, XIcon } from "@phosphor-icons/react";
import { usePathname, useRouter } from "next/navigation";
import { useId, useOptimistic, useRef, useState, useTransition } from "react";
import {
  BUDGET_MAX, BUDGET_MIN, BUDGET_STEP, NO_FILTERS, SORTS, countFilters, toQuery, type Filters, type Sort,
} from "@/lib/filters";
import { rupees } from "@/lib/format";
import { AMENITIES, FURNISHINGS, GENDERS, SHARINGS, TYPES, keys } from "@/lib/options";
import type { College } from "@/lib/types";

type Update = (patch: Partial<Filters>) => void;

/** Filters on the left (or in a sheet on phones), results on the right. The URL is the only source of truth. */
export function FilterLayout({ filters: current, colleges, children }: { filters: Filters; colleges: College[]; children: React.ReactNode }) {
  const router = useRouter();
  const path = usePathname();
  const [pending, startTransition] = useTransition();
  const [filters, setOptimistic] = useOptimistic(current);
  const sheet = useRef<HTMLDialogElement>(null);
  const count = countFilters(filters);

  const update: Update = (patch) => {
    const next = { ...filters, ...patch };
    startTransition(() => {
      setOptimistic(next);
      router.replace(`${path}${toQuery(next)}`, { scroll: false });
    });
  };
  const clear = () => update({ ...NO_FILTERS, sort: filters.sort });

  return (
    <div className="lg:grid lg:grid-cols-[17rem_1fr] lg:gap-12">
      <aside aria-label="Filters" className="hidden lg:block">
        <div className="sticky top-16 -ml-1 max-h-[calc(100dvh-4rem)] overflow-y-auto py-6 pr-2 pl-1">
          <Panel filters={filters} colleges={colleges} update={update} />
          {count > 0 && <button type="button" className="btn btn-quiet mt-8 w-full" onClick={clear}>Clear filters</button>}
        </div>
      </aside>

      <div>
        <div className="sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-20 -mx-4 flex items-center justify-between gap-3 bg-paper px-4 py-3 sm:-mx-6 sm:px-6 md:top-16 lg:mx-0 lg:justify-end lg:px-0 lg:py-6">
          <button type="button" className="btn btn-quiet lg:hidden" onClick={() => sheet.current?.showModal()}>
            <SlidersHorizontalIcon size={20} aria-hidden /> Filters{count > 0 && ` (${count})`}
          </button>
          <div className="flex items-center gap-2.5">
            <label htmlFor="sort" className="text-muted max-sm:sr-only">Sort by</label>
            <select id="sort" className="field w-auto rounded-full pr-2 pl-4" value={filters.sort} onChange={(e) => update({ sort: e.target.value as Sort })}>
              {keys(SORTS).map((s) => <option key={s} value={s}>{SORTS[s]}</option>)}
            </select>
          </div>
        </div>
        <div aria-busy={pending} className="pt-2 transition-opacity duration-200 aria-busy:opacity-45 lg:pt-0">
          {children}
        </div>
      </div>

      <dialog
        ref={sheet}
        aria-labelledby="filter-title"
        onClick={(e) => e.target === e.currentTarget && sheet.current?.close()}
        className="sheet mt-auto mb-0 h-[88dvh] max-h-none w-full max-w-none overflow-hidden rounded-t-card bg-paper p-0 sm:max-w-lg lg:hidden"
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between border-b border-line py-2 pr-2 pl-4">
            <h2 id="filter-title" className="text-xl font-bold">Filters</h2>
            <button type="button" aria-label="Close filters" className="grid size-11 place-items-center rounded-full hover:bg-line" onClick={() => sheet.current?.close()}>
              <XIcon size={22} aria-hidden />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto overscroll-contain p-4">
            <Panel filters={filters} colleges={colleges} update={update} />
          </div>
          <div className="flex gap-3 border-t border-line bg-surface p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
            <button type="button" className="btn btn-quiet" disabled={count === 0} onClick={clear}>Clear filters</button>
            <button type="button" className="btn btn-primary flex-1" onClick={() => sheet.current?.close()}>Show places</button>
          </div>
        </div>
      </dialog>
    </div>
  );
}

function Panel({ filters: f, colleges, update }: { filters: Filters; colleges: College[]; update: Update }) {
  return (
    <div className="grid gap-7">
      <Budget min={f.min} max={f.max} update={update} />
      <One legend="Near college" value={f.college} onChange={(college) => update({ college })}
        options={[[null, "Any"], ...colleges.map((c): [string, string] => [c.slug, c.short_name])]} />
      <Many legend="Type" options={TYPES} value={f.type} onChange={(type) => update({ type })} />
      <One legend="Who is it for" value={f.gender} onChange={(gender) => update({ gender })}
        options={[[null, "Any"], ["boys", GENDERS.boys], ["girls", GENDERS.girls]]} />
      <Many legend="Sharing" options={SHARINGS} value={f.sharing} onChange={(sharing) => update({ sharing })} />
      <Many legend="Furnishing" options={FURNISHINGS} value={f.furnishing} onChange={(furnishing) => update({ furnishing })} />
      <Many legend="Amenities" options={AMENITIES} value={f.amenities} onChange={(amenities) => update({ amenities })} />
    </div>
  );
}

function Many<K extends string>({ legend, options, value, onChange }: {
  legend: string; options: Record<K, string>; value: K[]; onChange: (v: K[]) => void;
}) {
  return (
    <fieldset>
      <legend className="label">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {keys(options).map((k) => (
          <label key={k} className="chip">
            <input type="checkbox" className="sr-only" checked={value.includes(k)}
              onChange={(e) => onChange(e.target.checked ? [...value, k] : value.filter((x) => x !== k))} />
            {options[k]}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function One<K extends string>({ legend, options, value, onChange }: {
  legend: string; options: [K | null, string][]; value: K | null; onChange: (v: K | null) => void;
}) {
  const name = useId();
  return (
    <fieldset>
      <legend className="label">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(([k, text]) => (
          <label key={k ?? ""} className="chip">
            <input type="radio" name={name} className="sr-only" checked={value === k} onChange={() => onChange(k)} />
            {text}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function Budget({ min, max, update }: { min: number; max: number; update: Update }) {
  const [range, setRange] = useState({ min, max });
  const [applied, setApplied] = useState({ min, max });
  if (applied.min !== min || applied.max !== max) {
    // The filter changed elsewhere (cleared, or the back button), so move the thumbs to match.
    setApplied({ min, max });
    setRange({ min, max });
  }
  const pct = (n: number) => ((n - BUDGET_MIN) / (BUDGET_MAX - BUDGET_MIN)) * 100;
  const text = (n: number) => (n >= BUDGET_MAX ? `${rupees(BUDGET_MAX)}+` : rupees(n));
  // Dragging only moves the slider. The search runs once it is let go.
  const commit = () => {
    if (range.min !== min || range.max !== max) update(range);
  };
  const shared = {
    min: BUDGET_MIN, max: BUDGET_MAX, step: BUDGET_STEP, className: "range",
    onPointerUp: commit, onKeyUp: commit, onBlur: commit,
  } as const;

  return (
    <fieldset>
      <legend className="label">Monthly rent</legend>
      <p className="text-muted tabular-nums">{text(range.min)} to {text(range.max)}</p>
      <div className="relative mt-2 h-11">
        <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-line" />
        <div className="absolute top-1/2 h-1 -translate-y-1/2 rounded-full bg-accent" style={{ left: `${pct(range.min)}%`, right: `${100 - pct(range.max)}%` }} />
        <input type="range" {...shared} aria-label="Lowest rent" aria-valuetext={text(range.min)} value={range.min}
          style={{ zIndex: range.min > (BUDGET_MIN + BUDGET_MAX) / 2 ? 2 : 1 }}
          onChange={(e) => setRange((r) => ({ ...r, min: Math.min(Number(e.target.value), r.max - BUDGET_STEP) }))} />
        <input type="range" {...shared} aria-label="Highest rent" aria-valuetext={text(range.max)} value={range.max} style={{ zIndex: 1 }}
          onChange={(e) => setRange((r) => ({ ...r, max: Math.max(Number(e.target.value), r.min + BUDGET_STEP) }))} />
      </div>
    </fieldset>
  );
}

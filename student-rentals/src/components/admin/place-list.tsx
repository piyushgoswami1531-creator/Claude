"use client";

import { useState, useTransition } from "react";
import { addArea, addCollege, removePlace, renamePlace, type Result } from "@/app/admin/actions";

type Row = { id: string; name: string; short_name?: string };

export function PlaceList({ table, title, rows }: { table: "colleges" | "areas"; title: string; rows: Row[] }) {
  const college = table === "colleges";
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const [draft, setDraft] = useState({ name: "", short_name: "" });

  const run = (work: () => Promise<Result>, done?: () => void) =>
    start(async () => {
      const res = await work().catch((): Result => ({ ok: false, message: "That did not work. Check your connection." }));
      setError(res.ok ? "" : res.message);
      if (res.ok) done?.();
    });

  return (
    <section aria-labelledby={table} aria-busy={pending} className="mt-12 border-t border-line pt-8">
      <h2 id={table} className="text-xl font-bold">{title}</h2>
      <ul className="mt-4 grid grid-cols-1 gap-3">
        {rows.map((r) => (
          <PlaceRow key={`${r.id}-${r.name}-${r.short_name}`} row={r} college={college} pending={pending}
            save={(form) => run(() => renamePlace(table, r.id, form))}
            remove={() => {
              const extra = college ? " Its distances will be removed from every listing." : "";
              if (confirm(`Remove ${r.short_name ?? r.name}?${extra}`)) run(() => removePlace(table, r.id));
            }} />
        ))}
      </ul>
      <form
        className="mt-5 flex flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          run(() => (college ? addCollege(draft.short_name, draft.name) : addArea(draft.name)), () => setDraft({ name: "", short_name: "" }));
        }}
      >
        {college && (
          <div className="w-28">
            <label htmlFor="new-short" className="label">Short name</label>
            <input id="new-short" className="field" required maxLength={20} value={draft.short_name} onChange={(e) => setDraft({ ...draft, short_name: e.target.value })} />
          </div>
        )}
        <div className="min-w-40 flex-1">
          <label htmlFor={`new-${table}`} className="label">{college ? "Full name" : "Area name"}</label>
          <input id={`new-${table}`} className="field" required={!college} maxLength={college ? 120 : 80} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
        </div>
        <button className="btn btn-primary" disabled={pending}>Add</button>
      </form>
      <p role="alert" className="error empty:hidden">{error}</p>
    </section>
  );
}

function PlaceRow({ row, college, pending, save, remove }: {
  row: Row; college: boolean; pending: boolean; save: (form: { name: string; short_name?: string }) => void; remove: () => void;
}) {
  const [name, setName] = useState(row.name);
  const [short, setShort] = useState(row.short_name ?? "");
  const label = row.short_name ?? row.name;
  const changed = name !== row.name || (college && short !== row.short_name);
  return (
    <li className="flex flex-wrap items-center gap-2">
      {college && <input aria-label={`Short name of ${label}`} className="field w-28" maxLength={20} value={short} onChange={(e) => setShort(e.target.value)} />}
      <input aria-label={`Name of ${label}`} className="field w-auto min-w-40 flex-1" maxLength={college ? 120 : 80} value={name} onChange={(e) => setName(e.target.value)} />
      {changed && <button type="button" className="btn btn-primary" disabled={pending} onClick={() => save({ name, short_name: short })}>Save</button>}
      <button type="button" aria-label={`Remove ${label}`} className="btn btn-quiet text-danger" disabled={pending} onClick={remove}>Remove</button>
    </li>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { saveListing } from "@/app/admin/actions";
import { AMENITIES, FURNISHINGS, GENDERS, SHARINGS, TYPES, keys } from "@/lib/options";
import type { Area, College, Listing } from "@/lib/types";
import { checkListing, type Errors, type ListingForm } from "@/lib/validation";
import { Field, focusFirstError } from "./field";
import { PhotoManager } from "./photo-manager";

const toForm = (l?: Listing): ListingForm => ({
  title: l?.title ?? "", description: l?.description ?? "", type: l?.type ?? "pg",
  rent: l ? String(l.rent) : "", deposit: l ? String(l.deposit) : "", area_id: l?.area_id ?? "",
  gender: l?.gender ?? "any", furnishing: l?.furnishing ?? "full", sharing: l?.sharing ?? "",
  amenities: l?.amenities ?? [], house_rules: l?.house_rules ?? "", available_from: l?.available_from ?? "",
  map_url: l?.map_url ?? "", photos: l?.photos ?? [],
  distances: Object.fromEntries(l?.distances.map((d) => [d.college.id, String(d.distance_km)]) ?? []),
  is_available: l?.is_available ?? true, is_featured: l?.is_featured ?? false, is_published: l?.is_published ?? false,
});

export function ListingEditor({ id, listing, areas, colleges, previews }: {
  id: string; listing?: Listing; areas: Area[]; colleges: College[]; previews: Record<string, string>;
}) {
  const router = useRouter();
  const [form, setForm] = useState(() => toForm(listing));
  const [errors, setErrors] = useState<Errors>({});
  const [message, setMessage] = useState("");
  const [dirty, setDirty] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saving, startSaving] = useTransition();

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function set<K extends keyof ListingForm>(key: K, value: ListingForm[K] | ((old: ListingForm[K]) => ListingForm[K])) {
    setDirty(true);
    setForm((f) => ({ ...f, [key]: typeof value === "function" ? value(f[key]) : value }));
  }
  const bind = (key: "title" | "description" | "type" | "rent" | "deposit" | "area_id" | "gender" | "furnishing" | "sharing" | "house_rules" | "available_from" | "map_url") => ({
    value: form[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => set(key, e.target.value),
  });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const checked = checkListing(id, form);
    if (!checked.ok) {
      setErrors(checked.errors);
      setMessage("Some fields need fixing.");
      focusFirstError();
      return;
    }
    startSaving(async () => {
      const res = await saveListing(id, form).catch(() => ({ ok: false as const, message: "Saving failed. Check your connection.", errors: undefined }));
      if (res.ok) {
        setDirty(false);
        router.push("/admin");
        return;
      }
      setErrors(res.errors ?? {});
      setMessage(res.message);
      if (res.errors) focusFirstError();
    });
  }

  return (
    <form onSubmit={submit} noValidate className="mx-auto max-w-3xl">
      <h1 className="text-3xl font-bold tracking-tight">{listing ? "Edit listing" : "Add listing"}</h1>

      <Group title="Photos">
        <PhotoManager listingId={id} photos={form.photos} setPhotos={(u) => set("photos", u)} previews={previews} onBusy={setUploading} error={errors.photos} />
      </Group>

      <Group title="Basics">
        <Field id="title" label="Title" errors={errors}>{(p) => <input {...p} {...bind("title")} maxLength={100} />}</Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="type" label="Type" errors={errors}>{(p) => <select {...p} {...bind("type")}><Options of={TYPES} /></select>}</Field>
          <Field id="area_id" label="Area" errors={errors}>
            {(p) => <select {...p} {...bind("area_id")}><option value="">Choose an area</option>{areas.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select>}
          </Field>
          <Field id="rent" label="Monthly rent (₹)" errors={errors}>{(p) => <input {...p} {...bind("rent")} inputMode="numeric" autoComplete="off" />}</Field>
          <Field id="deposit" label="Deposit (₹)" hint="Leave empty for no deposit." errors={errors}>{(p) => <input {...p} {...bind("deposit")} inputMode="numeric" autoComplete="off" />}</Field>
          <Field id="gender" label="Who can stay" errors={errors}>{(p) => <select {...p} {...bind("gender")}><Options of={GENDERS} /></select>}</Field>
          <Field id="sharing" label="Sharing" errors={errors}>{(p) => <select {...p} {...bind("sharing")}><option value="">Whole place</option><Options of={SHARINGS} /></select>}</Field>
          <Field id="furnishing" label="Furnishing" errors={errors}>{(p) => <select {...p} {...bind("furnishing")}><Options of={FURNISHINGS} /></select>}</Field>
          <Field id="available_from" label="Available from" hint="Leave empty if it is free now." errors={errors}>{(p) => <input {...p} {...bind("available_from")} type="date" />}</Field>
        </div>
        <Field id="description" label="Description" errors={errors}>{(p) => <textarea {...p} {...bind("description")} rows={5} maxLength={3000} />}</Field>
      </Group>

      <Group title="Distance to colleges">
        <div className="grid gap-5 sm:grid-cols-3">
          {colleges.map((c) => (
            <Field key={c.id} id={`distance-${c.id}`} label={`${c.short_name} (km)`} errors={errors}>
              {(p) => <input {...p} inputMode="decimal" autoComplete="off" value={form.distances[c.id] ?? ""} onChange={(e) => { const v = e.target.value; set("distances", (d) => ({ ...d, [c.id]: v })); }} />}
            </Field>
          ))}
        </div>
        <Field id="map_url" label="Map link" hint="In Google Maps, tap Share and copy the link." errors={errors}>{(p) => <input {...p} {...bind("map_url")} type="url" autoComplete="off" />}</Field>
      </Group>

      <Group title="Amenities and rules">
        <fieldset>
          <legend className="label">Amenities</legend>
          <div className="flex flex-wrap gap-2">
            {keys(AMENITIES).map((a) => (
              <label key={a} className="chip">
                <input type="checkbox" className="sr-only" checked={form.amenities.includes(a)}
                  onChange={(e) => { const on = e.target.checked; set("amenities", (old) => (on ? [...old, a] : old.filter((x) => x !== a))); }} />
                {AMENITIES[a]}
              </label>
            ))}
          </div>
        </fieldset>
        <Field id="house_rules" label="House rules" hint="One rule per line." errors={errors}>{(p) => <textarea {...p} {...bind("house_rules")} rows={4} maxLength={2000} />}</Field>
      </Group>

      <Group title="Visibility">
        {([
          ["is_published", "Published", "Anyone can see it. Turn off to keep it as a draft."],
          ["is_available", "Available", "Turn off once it is rented out. It then leaves the search."],
          ["is_featured", "Featured", "Shown on the home page."],
        ] as const).map(([key, label, hint]) => (
          <label key={key} className="flex min-h-11 items-start gap-3">
            <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-accent" checked={form[key]} onChange={(e) => set(key, e.target.checked)} />
            <span><span className="font-semibold">{label}</span><span className="block text-sm text-muted">{hint}</span></span>
          </label>
        ))}
      </Group>

      <div className="sticky bottom-0 mt-10 flex flex-wrap items-center gap-3 border-t border-line bg-paper py-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        <button className="btn btn-primary" disabled={saving || uploading}>{uploading ? "Uploading photos" : saving ? "Saving" : "Save listing"}</button>
        <button type="button" className="btn btn-quiet" disabled={saving} onClick={() => (!dirty || confirm("Leave without saving?")) && router.push("/admin")}>Cancel</button>
        <p role="alert" className="font-medium text-danger">{message}</p>
      </div>
    </form>
  );
}

function Options({ of }: { of: Record<string, string> }) {
  return keys(of).map((k) => <option key={k} value={k}>{of[k]}</option>);
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-10 grid grid-cols-1 gap-5 border-t border-line pt-6">
      <h2 className="text-xl font-bold">{title}</h2>
      {children}
    </section>
  );
}

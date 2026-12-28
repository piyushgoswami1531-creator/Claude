"use client";

import { ArrowLeftIcon, ArrowRightIcon, ImagesIcon, StarIcon, TrashIcon } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { createUploads } from "@/app/admin/actions";
import { compress } from "@/lib/compress";
import type { Photo } from "@/lib/types";
import { MAX_PHOTOS } from "@/lib/validation";

export function PhotoManager({ listingId, photos, setPhotos, previews, onBusy, error }: {
  listingId: string;
  photos: Photo[];
  setPhotos: (update: (old: Photo[]) => Photo[]) => void;
  previews: Record<string, string>;
  onBusy: (busy: boolean) => void;
  error?: string;
}) {
  const [local, setLocal] = useState<Record<string, string>>({});
  const [status, setStatus] = useState("");
  const [problems, setProblems] = useState<string[]>([]);
  const urls = useRef<string[]>([]);

  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), []);

  async function add(files: File[]) {
    const room = MAX_PHOTOS - photos.length;
    const batch = files.slice(0, room);
    const issues = files.length > room ? [`Only ${MAX_PHOTOS} photos fit. ${files.length - room} left out.`] : [];
    setProblems(issues);
    if (!batch.length) return;
    onBusy(true);
    try {
      const uploads = await createUploads(listingId, batch.length);
      if (!uploads) throw new Error("Uploading is not possible right now. Check that you are still signed in.");
      for (const [i, file] of batch.entries()) {
        setStatus(`Uploading photo ${i + 1} of ${batch.length}`);
        try {
          const { blob, width, height } = await compress(file);
          const { path, url } = uploads[i];
          const res = await fetch(url, { method: "PUT", headers: { "Content-Type": "image/jpeg" }, body: blob });
          if (!res.ok) throw new Error(`${file.name} did not upload. Try it again.`);
          const preview = URL.createObjectURL(blob);
          urls.current.push(preview);
          setLocal((old) => ({ ...old, [path]: preview }));
          setPhotos((old) => [...old, { path, width, height }]);
        } catch (e) {
          issues.push(e instanceof TypeError ? `${file.name} did not upload. Check your connection.` : (e as Error).message);
        }
      }
    } catch (e) {
      issues.push(e instanceof TypeError ? "Uploading failed. Check your connection." : (e as Error).message);
    } finally {
      setProblems([...issues]);
      setStatus("");
      onBusy(false);
    }
  }

  const move = (from: number, to: number) =>
    setPhotos((old) => {
      const next = [...old];
      next.splice(to, 0, ...next.splice(from, 1));
      return next;
    });

  const tool = "grid size-11 place-items-center rounded-full hover:bg-line disabled:opacity-30";

  return (
    <div>
      {photos.length > 0 && (
        <ol className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {photos.map((p, i) => (
            <li key={p.path} className="overflow-hidden rounded-card border border-line bg-surface">
              {/* eslint-disable-next-line @next/next/no-img-element -- local and signed previews */}
              <img src={local[p.path] ?? previews[p.path]} alt={`Photo ${i + 1}`} className="aspect-4/3 w-full object-cover" />
              <p className="px-3 pt-2 text-sm font-semibold">{i === 0 ? "Cover photo" : `Photo ${i + 1}`}</p>
              <div className="flex justify-between">
                <button type="button" className={tool} disabled={i === 0} aria-label={`Move photo ${i + 1} earlier`} onClick={() => move(i, i - 1)}><ArrowLeftIcon size={18} aria-hidden /></button>
                <button type="button" className={tool} disabled={i === photos.length - 1} aria-label={`Move photo ${i + 1} later`} onClick={() => move(i, i + 1)}><ArrowRightIcon size={18} aria-hidden /></button>
                <button type="button" className={tool} disabled={i === 0} aria-label={`Use photo ${i + 1} as cover`} onClick={() => move(i, 0)}><StarIcon size={18} aria-hidden /></button>
                <button type="button" className={`${tool} text-danger`} aria-label={`Remove photo ${i + 1}`} onClick={() => setPhotos((old) => old.filter((x) => x.path !== p.path))}><TrashIcon size={18} aria-hidden /></button>
              </div>
            </li>
          ))}
        </ol>
      )}
      <label className="btn btn-quiet has-disabled:opacity-55 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent">
        <ImagesIcon size={20} aria-hidden /> {status || "Add photos"}
        <input type="file" accept="image/*" multiple className="sr-only" disabled={!!status || photos.length >= MAX_PHOTOS}
          onChange={(e) => { const files = [...(e.target.files ?? [])]; e.target.value = ""; void add(files); }} />
      </label>
      <p className="hint">Up to {MAX_PHOTOS}. They are made smaller before uploading. Landscape photos look best.</p>
      <div role="alert">
        {error && <p className="error">{error}</p>}
        {problems.map((p) => <p key={p} className="error">{p}</p>)}
      </div>
    </div>
  );
}

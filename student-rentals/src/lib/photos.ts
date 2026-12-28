import type { Listing, Photo } from "./types";

/** Demo photos are static files ("/demo/..."); real ones are served by /photos, which respects row level security. */
export const photoSrc = (p: Pick<Photo, "path">) => (p.path.startsWith("/") ? p.path : `/photos/${p.path}`);

export const photoAlt = (l: Pick<Listing, "title">, i = 0) => (i ? `${l.title}, photo ${i + 1}` : l.title);

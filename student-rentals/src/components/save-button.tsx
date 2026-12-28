"use client";

import { HeartIcon } from "@phosphor-icons/react";
import { toggleSaved, useSaved } from "./saved-store";

export function SaveButton({ id, title, withText = false }: { id: string; title: string; withText?: boolean }) {
  const saved = useSaved().includes(id);
  return (
    <button
      type="button"
      onClick={() => toggleSaved(id)}
      aria-pressed={saved}
      aria-label={withText ? undefined : `Save ${title}`}
      className={
        withText
          ? "btn btn-quiet"
          : "grid size-11 place-items-center rounded-full bg-surface text-ink transition duration-200 hover:text-accent active:scale-90 aria-pressed:text-accent"
      }
    >
      <HeartIcon size={22} weight={saved ? "fill" : "regular"} aria-hidden />
      {withText && (saved ? "Saved" : "Save")}
    </button>
  );
}

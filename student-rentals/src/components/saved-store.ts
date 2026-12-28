"use client";

import { useSyncExternalStore } from "react";

const KEY = "saved-listings";
const EMPTY: string[] = [];
const listeners = new Set<() => void>();
let raw: string | null = null;
let value: string[] = EMPTY;

/** Returns the same array until storage actually changes, as useSyncExternalStore requires. */
function read(): string[] {
  let next: string | null = null;
  try {
    next = localStorage.getItem(KEY);
  } catch {
    return value; // Storage is blocked: keep this visit's list in memory.
  }
  if (next !== raw) {
    raw = next;
    try {
      const parsed: unknown = JSON.parse(next ?? "[]");
      value = Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : EMPTY;
    } catch {
      value = EMPTY;
    }
  }
  return value;
}

function write(ids: string[]) {
  value = ids;
  try {
    raw = JSON.stringify(ids);
    localStorage.setItem(KEY, raw);
  } catch {
    // Storage is blocked or full: the in-memory list still works.
  }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  window.addEventListener("storage", l);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", l);
  };
}

export const useSaved = () => useSyncExternalStore(subscribe, read, () => EMPTY);

export function toggleSaved(id: string) {
  const ids = read();
  write(ids.includes(id) ? ids.filter((x) => x !== id) : [id, ...ids].slice(0, 100));
}

export function removeSaved(gone: string[]) {
  if (gone.length) write(read().filter((id) => !gone.includes(id)));
}

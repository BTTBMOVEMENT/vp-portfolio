"use client";

import { useSyncExternalStore } from "react";

function subscribe(cb: () => void) {
  const id = window.setInterval(cb, 30_000);
  document.addEventListener("visibilitychange", cb);
  return () => {
    window.clearInterval(id);
    document.removeEventListener("visibilitychange", cb);
  };
}

/** The calendar day of a moment where the reader is, as YYYY-MM-DD. */
export function dayOf(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

const today = () => dayOf(new Date());
const never = () => () => {};

/** The day a column belongs to. A date written with its own time zone keeps its day; one in UTC, as the Studio saves it, is read on the reader's clock. */
export const dayWritten = (date: string) => (/T.*Z$/.test(date) ? dayOf(new Date(date)) : date.slice(0, 10));

/** False while the page is still what the server sent, which cannot know the reader's own day. */
export const useOnReader = () => useSyncExternalStore(never, () => true, () => false);

/** The reader's own calendar day as YYYY-MM-DD. It changes at midnight without a reload. */
export function useToday(fallback: string) {
  return useSyncExternalStore(subscribe, today, () => fallback);
}

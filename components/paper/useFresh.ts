"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

const AWAY = 60_000;
/** After this long even a piece held open or a film belongs to an earlier sitting. */
const LONG_AWAY = 3 * 60 * 60_000;

/**
 * A paper left open must not show an old day when the reader comes back to it. After a minute away it asks for
 * the build that is live now: a newer one is opened anew, otherwise only the columns and the Studio's text are fetched again.
 */
export function useFresh(build: string, busy: boolean) {
  const router = useRouter();
  useEffect(() => {
    let left = document.visibilityState === "hidden" ? 0 : Infinity;
    const onChange = async () => {
      if (document.visibilityState === "hidden") {
        left = Date.now();
        return;
      }
      if (Date.now() - left < (busy ? LONG_AWAY : AWAY)) return;
      left = Infinity;
      try {
        const live = await (await fetch("/api/paper-build", { cache: "no-store" })).json();
        if (live.build !== build) window.location.reload();
        else router.refresh();
      } catch {
        // without a connection the paper in hand stays
      }
    };
    document.addEventListener("visibilitychange", onChange);
    window.addEventListener("pageshow", onChange);
    return () => {
      document.removeEventListener("visibilitychange", onChange);
      window.removeEventListener("pageshow", onChange);
    };
  }, [build, busy, router]);
}

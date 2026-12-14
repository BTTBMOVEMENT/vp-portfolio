"use client";

import { useEffect, useState, type ReactNode } from "react";

/**
 * The preview tools (click-to-edit outlines, "Open in Studio") belong inside the Studio only.
 * The browser keeps the preview switch on after the Studio is closed, so a visit to the site
 * itself would still show them: outside the Studio the switch is turned off and the page reloaded.
 */
export default function PreviewOnlyInStudio({ children }: { children: ReactNode }) {
  const [inside, setInside] = useState<boolean | null>(null);
  useEffect(() => {
    // the Studio shows the site in a frame, or in a window it opened itself
    const studio = window.self !== window.top || window.opener != null;
    queueMicrotask(() => setInside(studio));
    if (studio) return;
    fetch("/api/draft-mode/disable", { cache: "no-store" })
      .then(() => window.location.reload())
      .catch(() => {});
  }, []);
  return inside ? <>{children}</> : null;
}

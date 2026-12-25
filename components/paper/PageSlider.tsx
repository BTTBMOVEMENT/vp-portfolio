"use client";

import { useEffect, useRef, useState } from "react";

/** Slides through the whole paper. The number moves with the finger; the paper opens where it is let go. */
export default function PageSlider({ page, count, name, label, onPick }: {
  /** The page that lies open, or the one the paper is on its way to. Counted from 1. */
  page: number;
  count: number;
  name: string;
  label: (page: number) => string;
  onPick: (page: number) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  /** Where the number is while it is being moved. Its own state, so that the sixteen pages are not drawn again. */
  const [held, setHeld] = useState<number | null>(null);
  const pick = useRef(onPick);
  useEffect(() => { pick.current = onPick; });

  // React's onChange speaks at every step of the way. The browser's own `change` comes once, at the end.
  useEffect(() => {
    const el = input.current;
    if (!el) return;
    const done = () => {
      pick.current(Number(el.value));
      setHeld(null);
    };
    el.addEventListener("change", done);
    return () => el.removeEventListener("change", done);
  }, []);

  const at = held ?? page;
  return (
    <div className="bp-slider" data-held={held === null ? undefined : ""} style={{ "--at": (at - 1) / (count - 1), "--steps": count - 1 } as React.CSSProperties}>
      <input ref={input} type="range" min={1} max={count} step={1} value={at} aria-label={name} aria-valuetext={label(at)}
        onChange={(e) => setHeld(Number(e.target.value))}
        onPointerCancel={() => setHeld(null)}
        // the arrow keys turn the paper elsewhere; here they move the slider
        onKeyDown={(e) => e.stopPropagation()} />
      <span className="bp-slider-knob" aria-hidden="true">{at}</span>
      {held !== null && <span className="bp-slider-says" aria-hidden="true">{label(at)}</span>}
    </div>
  );
}

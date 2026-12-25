"use client";

import { useEffect, useRef } from "react";

/** A press photograph that moves. It only plays while its page is lying open and on screen. */
export default function MovingPhoto({ clip, ratio, alt, active }: { clip: string; ratio: string; alt: string; active: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (!active || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      video.pause();
      return;
    }
    const seen = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) video.play().catch(() => {});
      else video.pause();
    });
    seen.observe(video);
    return () => seen.disconnect();
  }, [active]);

  return (
    <span className="bp-photo" style={{ aspectRatio: ratio }}>
      <video ref={ref} src={`/paper/${clip}.mp4`} poster={`/paper/${clip}.jpg`} muted loop playsInline preload={active ? "auto" : "none"} aria-label={alt} />
    </span>
  );
}

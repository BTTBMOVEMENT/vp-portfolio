"use client";

import { useState } from "react";
import type { Film } from "./types";
import { useDesk } from "./Pages";

/** A film printed in the paper: its own still until it is pressed, then it plays in place. */
export default function FilmFrame({ film, active }: { film: Film; active: boolean }) {
  const { lang, words } = useDesk();
  const [playing, setPlaying] = useState(false);
  // the large still does not exist for every film; YouTube then answers with a tiny grey one
  const [still, setStill] = useState<"maxresdefault" | "hqdefault" | "">("maxresdefault");
  const next = () => setStill((s) => (s === "maxresdefault" ? "hqdefault" : ""));
  const check = (img: HTMLImageElement | null) => {
    if (img?.complete && img.naturalWidth <= 120) next();
  };
  // a film stops when its page is turned
  if (playing && !active) setPlaying(false);
  return (
    <figure className="bp-reel">
      {playing ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${film.id}?autoplay=1&rel=0&playsinline=1`}
          title={film.title[lang]}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          referrerPolicy="strict-origin-when-cross-origin"
        />
      ) : (
        <button type="button" onClick={() => setPlaying(true)} aria-label={`${words.film}: ${film.title[lang]}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {still && <img ref={check} src={`https://i.ytimg.com/vi/${film.id}/${still}.jpg`} alt="" draggable={false}
            onLoad={(e) => check(e.currentTarget)} onError={next} />}
          <span aria-hidden>▶</span>
        </button>
      )}
      <figcaption>{film.title[lang]} <small>{film.channel}</small></figcaption>
    </figure>
  );
}

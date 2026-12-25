"use client";

import { useState } from "react";
import type { Film } from "./types";
import { useDesk } from "./Pages";

/** A film printed in the paper: its own still until it is pressed. The player then lies over it. */
export default function FilmFrame({ film }: { film: Film }) {
  const { lang, words, play, film: showing } = useDesk();
  // the large still does not exist for every film; YouTube then answers with a tiny grey one
  const [still, setStill] = useState<"maxresdefault" | "hqdefault" | "">("maxresdefault");
  const next = () => setStill((s) => (s === "maxresdefault" ? "hqdefault" : ""));
  const check = (img: HTMLImageElement | null) => {
    if (img?.complete && img.naturalWidth <= 120) next();
  };
  return (
    <figure className="bp-reel" data-playing={showing === film.id ? "" : undefined}>
      <button type="button" data-film-place={film.id} onClick={() => play(film)} aria-label={`${words.film}: ${film.title[lang]}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {still && <img ref={check} src={`https://i.ytimg.com/vi/${film.id}/${still}.jpg`} alt="" draggable={false}
          onLoad={(e) => check(e.currentTarget)} onError={next} />}
        <span aria-hidden>▶</span>
      </button>
      <figcaption>{film.title[lang]} <small>{film.channel}</small></figcaption>
    </figure>
  );
}

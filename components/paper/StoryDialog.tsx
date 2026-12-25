"use client";

import { useEffect, useRef, useState } from "react";
import MovingPhoto from "./MovingPhoto";
import { useDesk } from "./Pages";
import { longDate } from "./words";

/** A story cut out of the paper and held up close, with its film and the way to the original. */
export default function StoryDialog({ id, film, onClose }: { id: string; film: boolean; onClose: () => void }) {
  const { edition, lang, words } = useDesk();
  const ref = useRef<HTMLDialogElement>(null);
  const [playing, setPlaying] = useState(film);
  const story = edition.stories[id];

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog ref={ref} className="bp-dialog" onClose={onClose} aria-label={story.title[lang]}
      onClick={(e) => e.target === e.currentTarget && ref.current?.close()}>
      <div className="bp-clipping">
        <button type="button" className="bp-close" onClick={() => ref.current?.close()}>{words.close}</button>
        <p className="bp-kicker">{story.kicker[lang]}</p>
        <h2>{story.title[lang]}</h2>
        {story.deck && <p className="bp-deck">{story.deck[lang]}</p>}
        {story.video && playing ? (
          <figure className="bp-figure">
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${story.video.id}?autoplay=1&rel=0`}
              title={story.video.title[lang]}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              referrerPolicy="strict-origin-when-cross-origin"
            />
            <figcaption>
              {story.video.title[lang]} · {story.video.channel} <small>{words.filmNote}</small>
            </figcaption>
          </figure>
        ) : (
          story.photo && (
            <figure className="bp-figure">
              <MovingPhoto clip={story.photo.clip} ratio={story.photo.ratio} alt={story.photo.caption[lang]} active />
              <figcaption>{story.photo.caption[lang]} <small>{words.illustration}</small></figcaption>
            </figure>
          )
        )}
        <div className="bp-clipping-body">{story.body[lang].map((p) => <p key={p}>{p}</p>)}</div>
        <div className="bp-actions">
          {story.video && !playing && (
            <button type="button" onClick={() => setPlaying(true)}><span aria-hidden>▶</span> {words.film}</button>
          )}
          <a href={story.source.url} target="_blank" rel="noopener noreferrer">{words.read}</a>
          <span>{story.source.name}, {longDate(story.source.date, lang)}</span>
        </div>
      </div>
    </dialog>
  );
}

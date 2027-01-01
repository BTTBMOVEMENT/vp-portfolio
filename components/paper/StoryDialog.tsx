"use client";

import { useEffect, useRef } from "react";
import { PhotoBlock, Source, useDesk } from "./Pages";
import { shortDate } from "./words";

/** A story cut out of the paper and held up close, with its film and the way to the original. */
export default function StoryDialog({ id, onClose }: { id: string; onClose: () => void }) {
  const { edition, lang, words, play } = useDesk();
  const ref = useRef<HTMLDialogElement>(null);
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
        <PhotoBlock photo={story.photo} />
        <div className="bp-clipping-body">
          {story.body[lang].map((p) => <p key={p}>{p}</p>)}
          {story.more?.map((part) => (
            <section key={part.head.en}>
              <h3>{part.head[lang]}</h3>
              {part.body[lang].map((p) => <p key={p}>{p}</p>)}
              {part.source && <Source of={part.source} />}
            </section>
          ))}
        </div>
        <div className="bp-actions">
          {story.video && (
            <button type="button" onClick={() => { ref.current?.close(); play(story.video!); }}><span aria-hidden>▶</span> {words.film}</button>
          )}
          <a href={story.source.url} target="_blank" rel="noopener noreferrer">{words.read}</a>
          <span>{story.source.name}, {shortDate(story.source.date, lang)}</span>
        </div>
      </div>
    </dialog>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { useDesk } from "./Pages";
import { longDate } from "./words";

/** The papers of earlier days, newest first, each with the headline that led its front page. */
export default function ArchiveDialog({ onClose }: { onClose: () => void }) {
  const { archive, archived, edition, lang, words } = useDesk();
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog ref={ref} className="bp-dialog" onClose={onClose} aria-label={words.archive}
      onClick={(e) => e.target === e.currentTarget && ref.current?.close()}>
      <div className="bp-clipping">
        <button type="button" className="bp-close" onClick={() => ref.current?.close()}>{words.close}</button>
        <h2>{words.archive}</h2>
        <ol className="bp-archive">
          {archive.map(({ date, title }, i) => (
            <li key={date}>
              <Link href={i ? `/paper?date=${date}` : "/paper"} prefetch={false} aria-current={(archived ? date === edition.date : i === 0) ? "page" : undefined}
                onClick={() => ref.current?.close()}>
                <time dateTime={date}>{longDate(date, lang)}{i === 0 && <em> {words.newest}</em>}</time>
                <b>{title[lang]}</b>
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </dialog>
  );
}

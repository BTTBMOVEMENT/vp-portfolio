"use client";

import { useEffect, useRef } from "react";
import { ColumnBody, columnText, inBoth } from "./ColumnText";
import { useDesk } from "./Pages";
import { longDate } from "./words";

/** A whole column, held up close. The paper's own language button lies behind it, so it has one too. */
export default function ColumnDialog({ id, onClose }: { id: string; onClose: () => void }) {
  const { columns, columnDesk, lang, switchLang, words } = useDesk();
  const ref = useRef<HTMLDialogElement>(null);
  const column = columns.find((c) => c.id === id) ?? columns[0];
  const text = columnText(column, lang);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog ref={ref} className="bp-dialog" onClose={onClose} aria-label={text.title}
      onClick={(e) => e.target === e.currentTarget && ref.current?.close()}>
      <div className="bp-clipping">
        <button type="button" className="bp-close" onClick={() => ref.current?.close()}>{words.close}</button>
        {inBoth(column) && (
          <button type="button" className="bp-close bp-c-lang" lang={lang === "ko" ? "en" : "ko"} onClick={switchLang}>
            {lang === "ko" ? "English" : "한국어"}
          </button>
        )}
        <p className="bp-kicker">{columnDesk[lang].name}</p>
        <h2 lang={text.lang}>{text.title}</h2>
        {text.deck && <p className="bp-deck" lang={text.lang}>{text.deck}</p>}
        <p className="bp-byline">{columnDesk[lang].byline} <time dateTime={column.date}>{longDate(column.date.slice(0, 10), lang)}</time></p>
        <ColumnBody column={column} lang={lang} players />
      </div>
    </dialog>
  );
}

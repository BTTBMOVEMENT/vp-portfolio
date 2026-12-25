"use client";

import { useEffect, useRef, useState } from "react";
import { ColumnBody, ColumnSideBySide, columnText, isPaired } from "./ColumnText";
import { useDesk } from "./Pages";
import { longDate } from "./words";

/** A whole column, held up close. */
export default function ColumnDialog({ id, startBoth, onClose }: { id: string; startBoth: boolean; onClose: () => void }) {
  const { columns, columnDesk, lang, words } = useDesk();
  const ref = useRef<HTMLDialogElement>(null);
  const column = columns.find((c) => c.id === id) ?? columns[0];
  const text = columnText(column, lang);
  const other = lang === "en" ? "ko" : "en";
  const paired = isPaired(column);
  const [both, setBoth] = useState(startBoth);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog ref={ref} className="bp-dialog" onClose={onClose} aria-label={text.title}
      onClick={(e) => e.target === e.currentTarget && ref.current?.close()}>
      <div className="bp-clipping">
        <button type="button" className="bp-close" onClick={() => ref.current?.close()}>{words.close}</button>
        <p className="bp-kicker">{columnDesk[lang].name}</p>
        <h2 lang={text.lang}>{text.title}</h2>
        {both && paired && <p className="bp-c-other" lang={other}>{column[other]?.title}</p>}
        {text.deck && <p className="bp-deck" lang={text.lang}>{text.deck}</p>}
        <p className="bp-byline">{columnDesk[lang].byline} <time dateTime={column.date}>{longDate(column.date.slice(0, 10), lang)}</time></p>
        {paired && <p className="bp-c-both"><button type="button" aria-pressed={both} onClick={() => setBoth(!both)}>{both ? words.oneLanguage : words.sideBySide}</button></p>}
        {both && paired ? <ColumnSideBySide column={column} lang={lang} /> : <ColumnBody column={column} lang={lang} players />}
      </div>
    </dialog>
  );
}

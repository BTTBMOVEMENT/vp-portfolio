"use client";

import Link from "next/link";
import { createContext, useContext, type ReactNode } from "react";
import { DAILY, todayIndex } from "../bible/daily";
import { ColumnFrame, columnText } from "./ColumnText";
import FilmFrame from "./FilmFrame";
import type { Column, ColumnDesk, Edition, Lang, Story } from "./types";
import { longDate, shortDate, type Words } from "./words";

type Desk = {
  edition: Edition;
  today: string;
  lang: Lang;
  words: Words;
  columnDesk: ColumnDesk;
  columns: Column[];
  columnRun: number;
  setColumnRun: (pages: number) => void;
  openColumn: (id: string) => void;
  open: (id: string, film?: boolean) => void;
  goTo: (page: number) => void;
};
export const DeskContext = createContext<Desk | null>(null);
export function useDesk() {
  const desk = useContext(DeskContext);
  if (!desk) throw new Error("useDesk needs a DeskContext");
  return desk;
}

function Source({ story }: { story: Story }) {
  const { lang, words } = useDesk();
  return (
    <p className="bp-source">
      <a href={story.source.url} target="_blank" rel="noopener noreferrer">
        {words.source}: {story.source.name}
      </a>
      <span>{shortDate(story.source.date, lang)}</span>
    </p>
  );
}

/** Large type in the place of a picture. */
function ArtBlock({ id }: { id: string }) {
  const { edition, lang } = useDesk();
  const art = edition.stories[id].art;
  if (!art) return null;
  if (art.type === "figure") {
    return <p className="bp-figure-art"><b>{art.value}</b> <span>{art.label[lang]}</span></p>;
  }
  if (art.type === "lines") {
    return (
      <dl className="bp-lines">
        {art.items.map((line) => (
          <div key={line.year}>
            <dt><b>{line.year}</b> {line.by}</dt>
            <dd lang="en">{line.text}</dd>
          </div>
        ))}
      </dl>
    );
  }
  return (
    <ul className="bp-books">
      {art.items.map((book) => (
        <li key={book.title}><b lang="en">{book.title}</b><i lang="en">{book.by}</i><span>{book.note[lang]}</span></li>
      ))}
    </ul>
  );
}

function Article({ id, size = "m", columns = 1, art, film, active = false }: {
  id: string; size?: "xl" | "l" | "m" | "s"; columns?: 1 | 2 | 3; art?: "above" | "beside"; film?: "above" | "beside"; active?: boolean;
}) {
  const { edition, lang, words, open } = useDesk();
  const story = edition.stories[id];
  const body = (
    <div className="bp-body" data-columns={columns}>
      {story.art?.type !== "books" && story.body[lang].map((p) => <p key={p}>{p}</p>)}
      {story.video && !film && (
        <button type="button" className="bp-film" onClick={() => open(id, true)}>
          <span aria-hidden>▶</span> {words.film}
        </button>
      )}
      <Source story={story} />
    </div>
  );
  return (
    <article className={`bp-article bp-${size}`} data-story={id}>
      <p className="bp-kicker">{story.kicker[lang]}</p>
      <h2>
        <button type="button" onClick={() => open(id)}>{story.title[lang]}</button>
      </h2>
      {story.deck && <p className="bp-deck">{story.deck[lang]}</p>}
      {art === "above" && <ArtBlock id={id} />}
      {art === "beside" || film ? (
        <div className={film ? `bp-film-${film}` : "bp-with-art"}>
          {film && story.video ? <FilmFrame film={story.video} active={active} /> : <ArtBlock id={id} />}
          {body}
        </div>
      ) : body}
    </article>
  );
}

/** A short notice on the front page that sends the reader to an inside page. */
function Teaser({ id, page }: { id: string; page: number }) {
  const { edition, lang, words, goTo } = useDesk();
  const story = edition.stories[id];
  return (
    <article className="bp-teaser">
      <p className="bp-kicker">{story.kicker[lang]}</p>
      <h3><button type="button" onClick={() => goTo(page)}>{story.title[lang]}</button></h3>
      {story.deck && <p>{story.deck[lang]}</p>}
      <button type="button" className="bp-turn-to" onClick={() => goTo(page)}>
        {words.page(page)}{words.turnTo && words.turnTo.slice(1)}
      </button>
    </article>
  );
}

function RunningHead({ n }: { n: number }) {
  const { today, lang, words } = useDesk();
  return (
    <header className="bp-running">
      <span>{words.page(n)}</span>
      <strong>{words.pages[n - 1]}</strong>
      <span>BTTB MOVEMENT · {longDate(today, lang)}</span>
    </header>
  );
}

/** The owner's column, announced on the front page. */
function ColumnNotice() {
  const { columnDesk, columns, lang, words, goTo } = useDesk();
  const column = columns[0];
  if (!column?.onFront) return null;
  const text = columnText(column, lang);
  return (
    <aside className="bp-notice">
      <p><b>{columnDesk[lang].name}</b></p>
      <h3><button type="button" onClick={() => goTo(6)}>{text.title}</button></h3>
      <button type="button" className="bp-turn-to" onClick={() => goTo(6)}>{words.onPage}</button>
    </aside>
  );
}

function Front({ active }: { active: boolean }) {
  const { edition, today, lang, words } = useDesk();
  return (
    <>
      <header className="bp-masthead">
        <h1>BTTB Movement</h1>
        <p className="bp-tagline">{words.tagline}</p>
        <div className="bp-dateline">
          <span>{words.trial}</span>
          <time dateTime={today}>{longDate(today, lang)}</time>
          <span>{words.gathered} {shortDate(edition.date, lang)}</span>
        </div>
      </header>
      <Article id="scotland" size="xl" columns={3} film="above" active={active} />
      <ColumnNotice />
      <div className="bp-row bp-row-3 bp-front-foot">
        <Teaser id="cgk" page={4} />
        <Teaser id="hapdong" page={2} />
        <Teaser id="mna" page={3} />
      </div>
      <p className="bp-motto">{words.motto}</p>
    </>
  );
}

function Korea({ active }: { active: boolean }) {
  return (
    <>
      <RunningHead n={2} />
      <Article id="hapdong" size="l" columns={2} />
      <Article id="icrc" size="m" film="beside" active={active} />
      <Article id="sfc" size="s" columns={2} />
    </>
  );
}

function NorthAmerica() {
  return (
    <>
      <RunningHead n={3} />
      <Article id="mna" size="l" art="beside" />
      <Article id="books" size="m" art="above" />
      <div className="bp-row bp-row-2">
        <Article id="redeemer" size="s" />
        <Article id="leestreet" size="s" />
      </div>
    </>
  );
}

function Europe() {
  return (
    <>
      <RunningHead n={4} />
      <Article id="cgk" size="l" art="above" columns={2} />
      <div className="bp-row bp-row-wide">
        <Article id="hungary" size="m" columns={2} />
        <Article id="transcarpathia" size="s" />
      </div>
    </>
  );
}

function World() {
  return (
    <>
      <RunningHead n={5} />
      <Article id="brora" size="l" art="above" columns={2} />
      <Article id="nigeria" size="l" columns={2} />
    </>
  );
}

/** The owner's own page: the newest column, or the one that was asked for. */
function ColumnPage() {
  const { columnDesk, columns, lang, setColumnRun, openColumn } = useDesk();
  const column = columns[0];
  const text = columnText(column, lang);
  const wording = columnDesk[lang];
  return (
    <>
      <RunningHead n={6} />
      <header className="bp-column-head" data-size={column.titleSize ?? "large"}>
        <p className="bp-column-name">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {columnDesk.portrait && <img src={columnDesk.portrait} alt="" />}
          <b>{wording.name}</b>
          <span>{wording.about}</span>
        </p>
        <h2 lang={text.lang}><button type="button" onClick={() => openColumn(column.id)}>{text.title}</button></h2>
        {text.deck && <p className="bp-deck" lang={text.lang}>{text.deck}</p>}
        <p className="bp-byline">{wording.byline} <time dateTime={column.date}>{longDate(column.date.slice(0, 10), lang)}</time></p>
      </header>
      <ColumnFrame column={column} lang={lang} part={0} onRun={setColumnRun} />
    </>
  );
}

function Opinion({ active }: { active: boolean }) {
  const { columnDesk, columns, lang, words, columnRun, openColumn } = useDesk();
  const earlier = columns.slice(1, 7);
  const wording = columnDesk[lang];
  return (
    <>
      <RunningHead n={7} />
      {columnRun > 1 && (
        <section className="bp-continued">
          <p className="bp-kicker">{wording.name} · {words.continued}</p>
          <ColumnFrame column={columns[0]} lang={lang} part={1} />
          {columnRun > 2 && (
            <button type="button" className="bp-film" onClick={() => openColumn(columns[0].id)}>{words.readColumn}</button>
          )}
        </section>
      )}
      <Article id="epc" size={columnRun > 1 ? "s" : "l"} columns={2} />
      {columnRun === 1 && <Article id="ferguson" size="m" film="above" columns={2} active={active} />}
      <section className="bp-earlier">
        <h2>{wording.earlier}</h2>
        {earlier.length ? (
          <ol>
            {earlier.map((c) => (
              <li key={c.id}>
                <button type="button" onClick={() => openColumn(c.id)}>
                  <b>{columnText(c, lang).title}</b><time dateTime={c.date}>{shortDate(c.date.slice(0, 10), lang)}</time>
                </button>
              </li>
            ))}
          </ol>
        ) : <p>{wording.empty}</p>}
      </section>
    </>
  );
}

function Back({ active }: { active: boolean }) {
  const { edition, today, lang, words } = useDesk();
  const verse = DAILY[todayIndex(new Date(`${today}T12:00:00`))];
  const films = Object.entries(edition.stories).filter(([, s]) => s.video);
  return (
    <>
      <RunningHead n={8} />
      <Article id="hymn" size="l" columns={2} art="above" />
      <section className="bp-verse">
        <p className="bp-kicker">{words.verse}</p>
        <p className="bp-orig" lang={verse.lang} dir={verse.lang === "hbo" ? "rtl" : "ltr"}>{verse.orig}</p>
        <p className="bp-translation">{lang === "ko" ? verse.ko : verse.kjv}</p>
        <p className="bp-ref">{verse.ref[lang]}</p>
        <Link href={verse.href}>{words.bible}</Link>
      </section>
      <section className="bp-pictures">
        <h2>{words.pictures}</h2>
        <ul className="bp-row bp-row-3">
          {films.map(([id, s]) => (
            <li key={id}>
              <FilmFrame film={s.video!} active={active} />
            </li>
          ))}
        </ul>
      </section>
      <p className="bp-colophon"><strong>{words.colophon}</strong> {words.colophonText} <Link href="/studio/structure/column" prefetch={false}>{words.editor}</Link></p>
    </>
  );
}

export const PAGES: Array<(props: { active: boolean }) => ReactNode> = [Front, Korea, NorthAmerica, Europe, World, ColumnPage, Opinion, Back];

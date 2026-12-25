"use client";

import Link from "next/link";
import { createContext, useContext, type ReactNode } from "react";
import { DAILY, todayIndex } from "../bible/daily";
import MovingPhoto from "./MovingPhoto";
import type { Edition, Lang, Story } from "./types";
import { longDate, shortDate, type Words } from "./words";

type Desk = {
  edition: Edition;
  today: string;
  lang: Lang;
  words: Words;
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

function Picture({ id, active }: { id: string; active: boolean }) {
  const { edition, lang, words, open } = useDesk();
  const photo = edition.stories[id].photo;
  if (!photo) return null;
  return (
    <figure className="bp-figure">
      <button type="button" onClick={() => open(id)} aria-label={`${words.more}: ${photo.caption[lang]}`}>
        <MovingPhoto clip={photo.clip} ratio={photo.ratio} alt={photo.caption[lang]} active={active} />
      </button>
      <figcaption>
        {photo.caption[lang]} <small>{words.illustration}</small>
      </figcaption>
    </figure>
  );
}

function Article({ id, size = "m", columns = 1, picture, active = false }: {
  id: string; size?: "xl" | "l" | "m" | "s"; columns?: 1 | 2 | 3; picture?: "top" | "inside"; active?: boolean;
}) {
  const { edition, lang, words, open } = useDesk();
  const story = edition.stories[id];
  return (
    <article className={`bp-article bp-${size}`}>
      <p className="bp-kicker">{story.kicker[lang]}</p>
      <h2>
        <button type="button" onClick={() => open(id)}>{story.title[lang]}</button>
      </h2>
      {story.deck && <p className="bp-deck">{story.deck[lang]}</p>}
      {picture === "top" && <Picture id={id} active={active} />}
      <div className="bp-body" data-columns={columns}>
        {picture === "inside" && <Picture id={id} active={active} />}
        {story.body[lang].map((p) => <p key={p}>{p}</p>)}
        {story.video && (
          <button type="button" className="bp-film" onClick={() => open(id, true)}>
            <span aria-hidden>▶</span> {words.film}
          </button>
        )}
        <Source story={story} />
      </div>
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
      <Article id="scotland" size="xl" columns={3} picture="top" active={active} />
      <div className="bp-row bp-row-3 bp-front-foot">
        <Teaser id="hapdong" page={2} />
        <Teaser id="cgk" page={4} />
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
      <Article id="hapdong" size="l" columns={2} picture="top" active={active} />
      <div className="bp-row bp-row-wide">
        <Article id="icrc" size="m" columns={2} />
        <Article id="sfc" size="s" />
      </div>
    </>
  );
}

function NorthAmerica({ active }: { active: boolean }) {
  return (
    <>
      <RunningHead n={3} />
      <Article id="mna" size="l" columns={2} />
      <Article id="books" size="m" columns={2} picture="inside" active={active} />
      <div className="bp-row bp-row-2">
        <Article id="redeemer" size="s" />
        <Article id="leestreet" size="s" />
      </div>
    </>
  );
}

function Europe({ active }: { active: boolean }) {
  return (
    <>
      <RunningHead n={4} />
      <Article id="cgk" size="l" columns={2} picture="top" active={active} />
      <div className="bp-row bp-row-wide">
        <Article id="hungary" size="m" columns={2} />
        <Article id="transcarpathia" size="s" />
      </div>
    </>
  );
}

function World({ active }: { active: boolean }) {
  return (
    <>
      <RunningHead n={5} />
      <Article id="brora" size="l" columns={2} picture="top" active={active} />
      <Article id="nigeria" size="m" columns={2} />
      <Article id="epc" size="s" columns={2} />
    </>
  );
}

function Back({ active }: { active: boolean }) {
  const { edition, today, lang, words, open } = useDesk();
  const verse = DAILY[todayIndex(new Date(`${today}T12:00:00`))];
  const films = Object.entries(edition.stories).filter(([, s]) => s.video);
  return (
    <>
      <RunningHead n={6} />
      <Article id="hymn" size="l" columns={2} picture="top" active={active} />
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
              <button type="button" onClick={() => open(id, true)}>
                <span aria-hidden>▶</span>
                <strong>{s.video!.title[lang]}</strong>
                <small>{s.video!.channel}</small>
              </button>
            </li>
          ))}
        </ul>
      </section>
      <p className="bp-colophon"><strong>{words.colophon}</strong> {words.colophonText}</p>
    </>
  );
}

export const PAGES: Array<(props: { active: boolean }) => ReactNode> = [Front, Korea, NorthAmerica, Europe, World, Back];

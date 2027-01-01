"use client";

import Link from "next/link";
import { createContext, Fragment, memo, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { vercelStegaSplit } from "@vercel/stega";
import { DAILY, todayIndex } from "../bible/daily";
import { ColumnFrame, columnText } from "./ColumnText";
import FilmFrame from "./FilmFrame";
import { placedStories, regionsOn } from "./layout";
import type { Ad, Column, ColumnDesk, Edition, Film, Group, Lang, Lesson, NewsPage, Paper, Photo, Placed, Region, Setting, Story, StudyWord, Term, VerseWording, Voice } from "./types";
import { fill, longDate, shortDate, type Words } from "./words";

type Desk = Paper & {
  today: string;
  lang: Lang;
  words: Words;
  columnDesk: ColumnDesk;
  /** Every column that has come out, newest first. */
  columns: Column[];
  /** The column of this paper, on a day that has one. */
  ownColumn?: Column;
  /** What the editor changed in "Word for today". */
  verses: VerseWording[];
  /** The film in the player, if there is one. */
  film?: string;
  play: (film: Film) => void;
  switchLang: () => void;
  openColumn: (id: string) => void;
  openArchive: () => void;
  open: (id: string) => void;
  goTo: (page: number) => void;
};
export const DeskContext = createContext<Desk | null>(null);
export function useDesk() {
  const desk = useContext(DeskContext);
  if (!desk) throw new Error("useDesk needs a DeskContext");
  return desk;
}

export function Source({ of: source }: { of: Story["source"] }) {
  const { lang, words } = useDesk();
  return (
    <p className="bp-source">
      <a href={source.url} target="_blank" rel="noopener noreferrer">
        {words.source}: {source.name}
      </a>
      <span>{shortDate(source.date, lang)}</span>
    </p>
  );
}

/** A picture put in from the Studio, printed like the rest of the paper or in its own colours. */
export function PhotoBlock({ photo }: { photo?: Photo }) {
  const { lang } = useDesk();
  if (!photo) return null;
  const caption = photo.caption?.[lang] || photo.caption?.en || photo.caption?.ko;
  return (
    <figure className="bp-photo" data-tone={photo.tone ?? "press"}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={photo.src} width={photo.width} height={photo.height} alt={caption ?? ""} draggable={false} />
      {(caption || photo.credit) && <figcaption>{caption} {photo.credit && <small>{photo.credit}</small>}</figcaption>}
    </figure>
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
        {art.items.map((line, i) => (
          <div key={i}>
            <dt><b>{line.year}</b> {line.by}</dt>
            <dd lang="en">{line.text}</dd>
          </div>
        ))}
      </dl>
    );
  }
  return (
    <ul className="bp-books">
      {art.items.map((book, i) => (
        <li key={i}><b lang="en">{book.title}</b><i lang="en">{book.by}</i><span>{book.note[lang]}</span></li>
      ))}
    </ul>
  );
}

function Article({ id, size, columns = 1, art, film }: Setting) {
  const { edition, lang, words, open, play } = useDesk();
  const story = edition.stories[id];
  if (!story) return null;
  const place = story.art && (art ?? (story.ownArt ? "above" : undefined));
  const body = (
    <div className="bp-body" data-columns={columns}>
      {!(art && story.art?.type === "books") && story.body[lang].map((p) => <p key={p}>{p}</p>)}
      {story.more && (
        <button type="button" className="bp-film" onClick={() => open(id)}>{words.readOn}</button>
      )}
      {story.video && !film && (
        <button type="button" className="bp-film" onClick={() => play(story.video!)}>
          <span aria-hidden>▶</span> {words.film}
        </button>
      )}
      <Source of={story.source} />
    </div>
  );
  return (
    <article className={`bp-article bp-${size}`} data-story={id}>
      <p className="bp-kicker">{story.kicker[lang]}</p>
      <h2>
        <button type="button" onClick={() => open(id)}>{story.title[lang]}</button>
      </h2>
      {story.deck && <p className="bp-deck">{story.deck[lang]}</p>}
      <PhotoBlock photo={story.photo} />
      {place === "above" && <ArtBlock id={id} />}
      {place === "beside" || (film && story.video) ? (
        <div className={film ? `bp-film-${film}` : "bp-with-art"}>
          {film && story.video ? <FilmFrame film={story.video} /> : <ArtBlock id={id} />}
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
  if (!story) return null;
  return (
    <article className="bp-teaser">
      <p className="bp-kicker">{story.kicker[lang]}</p>
      <h3><button type="button" onClick={() => goTo(page)}>{story.title[lang]}</button></h3>
      {story.deck && <p>{story.deck[lang]}</p>}
      <button type="button" className="bp-turn-to" onClick={() => goTo(page)}>
        {fill(words.turnTo, { n: page })}
      </button>
    </article>
  );
}

const REGION_NAME: Record<Region, keyof Words> = {
  northAmerica: "regionNorthAmerica", latinAmerica: "regionLatinAmerica", asia: "regionAsia", europe: "regionEurope", world: "regionWorld", korea: "regionKorea",
};

/** A news page is named after the regions it holds that day. Without a column its page is given to Calvin and Bavinck. */
export function pageName(words: Words, n: number, withColumn: boolean, edition: Edition) {
  if (n >= 2 && n <= 5) return regionsOn(edition, n).map(({ region }) => words[REGION_NAME[region]]).join(" · ") || words.barNews;
  return n === COLUMN_PAGE && !withColumn ? words.page8Teachers : words[`page${n}` as keyof Words];
}

function RunningHead({ n }: { n: number }) {
  const { edition, today, lang, words, ownColumn } = useDesk();
  return (
    <header className="bp-running">
      <span>{fill(words.pageLabel, { n })} · BTTB MOVEMENT</span>
      <strong>{pageName(words, n, Boolean(ownColumn), edition)}</strong>
      <span>{longDate(today, lang)}</span>
    </header>
  );
}

/** The owner's column, announced on the front page. */
function ColumnNotice() {
  const { columnDesk, ownColumn: column, lang, words, goTo } = useDesk();
  if (!column?.onFront) return null;
  const text = columnText(column, lang);
  return (
    <aside className="bp-notice">
      <p><b>{columnDesk[lang].name}</b></p>
      <h3><button type="button" onClick={() => goTo(COLUMN_PAGE)}>{text.title}</button></h3>
      <button type="button" className="bp-turn-to" onClick={() => goTo(COLUMN_PAGE)}>{fill(words.fullOn, { n: COLUMN_PAGE })}</button>
    </aside>
  );
}

export const COLUMN_PAGE = 8;

const pageOf = (edition: Edition, id: string) => placedStories(edition).find(({ setting }) => setting.id === id)?.page ?? 1;

function Front() {
  const { archived, edition, today, lang, words, openArchive } = useDesk();
  const { lead, teasers } = edition.pages.front;
  return (
    <>
      <header className="bp-masthead">
        <h1>BTTB Movement</h1>
        <p className="bp-tagline">{words.tagline}</p>
        <div className="bp-dateline">
          <span>{archived ? <Link href="/" prefetch={false}>{words.toNewest}</Link> : words.trial}</span>
          <button type="button" className="bp-date" title={words.archive} aria-haspopup="dialog" onClick={openArchive}>
            <time dateTime={today}>{longDate(today, lang)}</time>
          </button>
          <span>{words.gathered} {shortDate(edition.date, lang)}</span>
        </div>
      </header>
      <Article {...lead} />
      <ColumnNotice />
      <div className="bp-row bp-row-3 bp-front-foot">
        {teasers.map((id) => <Teaser key={id} id={id} page={pageOf(edition, id)} />)}
      </div>
      <p className="bp-motto">{words.motto}</p>
    </>
  );
}

function Stories({ of: stories }: { of: Placed[] }) {
  return stories.map((placed, i) => "row" in placed ? (
    <div key={i} className={`bp-row bp-row-${placed.row}`}>
      {placed.items.map((item) => <Article key={item.id} {...item} />)}
    </div>
  ) : <Article key={placed.id} {...placed} />);
}

/** The regions of a news page, each under its own name where the page holds more than one. */
const news = (n: number) => function RegionsPage() {
  const { edition, words } = useDesk();
  const regions = regionsOn(edition, n);
  return (
    <>
      <RunningHead n={n} />
      {regions.map(({ region, stories }) => (
        <Fragment key={region}>
          {regions.length > 1 && <h2 className="bp-section">{words[REGION_NAME[region]]}</h2>}
          <Stories of={stories} />
        </Fragment>
      ))}
    </>
  );
};

const filled = (n: number, name: NewsPage) => function FilledPage() {
  const { edition } = useDesk();
  return (
    <>
      <RunningHead n={n} />
      <Stories of={edition.pages[name]} />
    </>
  );
};

/* ---- Study: the reader's own day decides the lesson, and the reader may look back and ahead ---- */

const FIRST_DAY = Date.UTC(2026, 11, 25);
const FIRST_SUNDAY = Date.UTC(2026, 11, 27);
const DAY = 86_400_000;
const daysFrom = (start: number, today: string) => Math.floor((Date.parse(`${today}T00:00:00Z`) - start) / DAY);

function Steps({ onStep, prev, next, children, first, last }: {
  onStep: (by: number) => void; prev: string; next: string; children: ReactNode; first?: boolean; last?: boolean;
}) {
  return (
    <p className="bp-steps">
      <button type="button" onClick={() => onStep(-1)} disabled={first}>← {prev}</button>
      <span>{children}</span>
      <button type="button" onClick={() => onStep(1)} disabled={last}>{next} →</button>
    </p>
  );
}

/** Type as large as its place allows: a short answer is set big, a long section smaller. */
const setTo = (text: string, lang: Lang, room: number, largest: number) => {
  const size = Math.min(largest, (lang === "ko" ? room * 0.6 : room) / Math.sqrt(text.length));
  return { "--size": `${size.toFixed(2)}cqw` } as CSSProperties;
};

const WeekContext = createContext<{ week: number; step: (by: number) => void }>({ week: 0, step: () => {} });
const LessonContext = createContext<{ day: number; step: (by: number) => void }>({ day: 0, step: () => {} });

/** The question of the week and the lesson of the day, shared by the pages that lie side by side. */
export function StudyDesk({ children }: { children: ReactNode }) {
  const { today, weeks, days } = useDesk();
  const [weeksOn, setWeeksOn] = useState(0);
  const [daysOn, setDaysOn] = useState(0);
  const now = Math.min(weeks.length - 1, Math.max(0, Math.floor(daysFrom(FIRST_SUNDAY, today) / 7)));
  const week = Math.min(weeks.length - 1, Math.max(0, now + weeksOn));
  const day = (((daysFrom(FIRST_DAY, today) + daysOn) % days.length) + days.length) % days.length;
  return (
    <WeekContext value={{ week, step: (by) => setWeeksOn(week - now + by) }}>
      <LessonContext value={{ day, step: (by) => setDaysOn((d) => d + by) }}>{children}</LessonContext>
    </WeekContext>
  );
}

function Guide({ text, terms }: { text: string; terms: Term[] }) {
  const { lang, words } = useDesk();
  return (
    <section className="bp-guide">
      <h3>{words.guide}</h3>
      <p>{text}</p>
      {terms.length > 0 && (
        <dl>
          <dt className="bp-terms-head">{words.terms}</dt>
          {terms.map((term) => (
            <div key={term.word.en}><dt>{term.word[lang]}</dt> <dd>{term.text[lang]}</dd></div>
          ))}
        </dl>
      )}
    </section>
  );
}

function Catechism() {
  const { weeks, lang, words } = useDesk();
  const { week, step } = useContext(WeekContext);
  const item = weeks[week];
  const start = new Date(FIRST_SUNDAY + week * 7 * DAY).toISOString().slice(0, 10);
  return (
    <>
      <RunningHead n={12} />
      <section className="bp-catechism">
        <p className="bp-kicker">{fill(words.question, { n: week + 1 })}</p>
        <h2 style={setTo(item.question[lang], lang, 34, lang === "ko" ? 6.6 : 8)}>{item.question[lang]}</h2>
        <p className="bp-answer" style={setTo(item.answer[lang], lang, 38, 5)}><b>{words.answer}</b> {item.answer[lang]}</p>
        <PhotoBlock photo={item.photo} />
        {lang === "ko" && <p className="bp-original" lang="en"><b lang="ko">{words.original}</b> {item.question.en} {item.answer.en}</p>}
      </section>
      <Guide text={item.guide[lang]} terms={item.terms} />
      <section className="bp-proofs">
        <div><h3>{words.note}</h3><p>{item.note[lang]}</p></div>
        <div><h3>{words.proofs}</h3><p>{item.proofs[lang]}</p></div>
      </section>
      <Steps onStep={step} first={week === 0} last={week === weeks.length - 1} prev={words.prevWeek} next={words.nextWeek}>
        {fill(words.weekOf, { d: shortDate(start, lang) })}
      </Steps>
    </>
  );
}

function Confession() {
  const { weeks, lang, words } = useDesk();
  const { week } = useContext(WeekContext);
  const { chapter, section, title, text, guide, terms, photo } = weeks[week].confession;
  return (
    <>
      <RunningHead n={13} />
      <section className="bp-confession">
        <p className="bp-kicker">{fill(words.chapter, { c: chapter, s: section })}</p>
        <h2>{title[lang]}</h2>
        <p className="bp-creed" style={setTo(text[lang], lang, lang === "ko" ? 66 : 92, lang === "ko" ? 3.4 : 4.8)}>{text[lang]}</p>
        <PhotoBlock photo={photo} />
      </section>
      <Guide text={guide[lang]} terms={terms} />
      {lang === "ko" && (
        <section className="bp-creed-original">
          <h3>{words.original}</h3>
          <p lang="en">{text.en}</p>
          <p className="bp-small">{words.ownTranslation}</p>
        </section>
      )}
    </>
  );
}

function Word({ item, script }: { item: StudyWord; script: "hbo" | "grc" }) {
  const { lang, words } = useDesk();
  const { origin } = item;
  return (
    <li>
      <div className="bp-word">
        <span className="bp-level">{words[item.level]}</span>
        <b lang={script} dir={script === "hbo" ? "rtl" : "ltr"} data-long={item.word.length > 10 && script === "grc" ? "" : undefined}>{item.word}</b>
        <span className="bp-word-read">{lang === "ko" ? item.read : item.translit}</span>
        <strong>{item[lang]}</strong>
        <small>
          {fill(words.times, { n: item.times.toLocaleString("en-US") })} · <Link href={item.verse.href} prefetch={false}>{item.verse[lang]}</Link>
        </small>
        <small className="bp-bond">
          {item.bond[lang]}{item.mate && <> · <span lang={script === "hbo" ? "grc" : "hbo"}>{item.mate}</span></>}
        </small>
      </div>
      <div className="bp-word-note">
        <p>{item.note[lang]}</p>
        {origin && (
          <div className="bp-origin">
            <h3>{words[`origin_${origin.kind}`]}</h3>
            {origin.kin?.[lang] && <p className="bp-origin-kin">{origin.kin[lang]}</p>}
            <p>{origin.text[lang]}</p>
          </div>
        )}
      </div>
    </li>
  );
}

function LessonPage({ n, script, pick }: { n: number; script: "hbo" | "grc"; pick: (day: Paper["days"][number]) => Lesson }) {
  const { days, lang, words } = useDesk();
  const { day, step } = useContext(LessonContext);
  const { words: three, grammar, photo } = pick(days[day]);
  return (
    <>
      <RunningHead n={n} />
      <PhotoBlock photo={photo} />
      <section className="bp-words">
        <h2>{words.wordsToday}</h2>
        <ul>{three.map((item) => <Word key={item.level} item={item} script={script} />)}</ul>
        {three.some((item) => item.origin) && <p className="bp-origin-source">{words.originSource}</p>}
      </section>
      <section className="bp-grammar">
        <p className="bp-kicker">{fill(words.grammar, { n: day + 1 })}</p>
        <h2>{grammar.title[lang]}</h2>
        <p>{grammar.body[lang]}</p>
        <figure>
          <p className="bp-orig" lang={script} dir={script === "hbo" ? "rtl" : "ltr"}>{grammar.text}</p>
          <figcaption>{grammar.meaning[lang]} <Link href={grammar.ref.href} prefetch={false}>{grammar.ref[lang]}</Link></figcaption>
        </figure>
      </section>
      <Steps onStep={step} prev={words.prevDay} next={words.nextDay}>{day + 1} / {days.length}</Steps>
    </>
  );
}

const Hebrew = () => <LessonPage n={14} script="hbo" pick={(d) => d.hebrew} />;
const Greek = () => <LessonPage n={15} script="grc" pick={(d) => d.greek} />;

/* ---- Theology ---- */

/** Which of the voices the week has on page 7. */
const voiceOfWeek = (today: string, count: number) => Math.max(0, Math.floor(daysFrom(FIRST_SUNDAY, today) / 7)) % count;

function VoiceBlock({ voice, kicker }: { voice: Voice; kicker?: string }) {
  const { lang } = useDesk();
  return (
    <section className="bp-voice">
      {kicker && <p className="bp-kicker">{kicker}</p>}
      <blockquote>{voice.quote[lang]}</blockquote>
      <p className="bp-voice-who">{voice.who[lang]}</p>
      <div>
        <h2>{voice.title[lang]}</h2>
        <PhotoBlock photo={voice.photo} />
        <p>{voice.text[lang]}</p>
        <p className="bp-source"><a href={voice.url} target="_blank" rel="noopener noreferrer">{voice.ref[lang]}</a></p>
      </div>
    </section>
  );
}

/** Page 8 on a day without a column: three more voices, others each day. */
function Teachers() {
  const { voices, today } = useDesk();
  const now = voiceOfWeek(today, voices.length);
  const others = voices.filter((_, i) => i !== now);
  const day = Math.max(0, daysFrom(FIRST_DAY, today));
  const three = others.length > 3 ? [0, 1, 2].map((i) => others[(day * 3 + i) % others.length]) : others;
  return (
    <>
      <RunningHead n={COLUMN_PAGE} />
      {three.map((voice) => <VoiceBlock key={voice.quote.en} voice={voice} />)}
    </>
  );
}

function Journals() {
  const { edition, voices, today, words } = useDesk();
  return (
    <>
      <RunningHead n={7} />
      <VoiceBlock voice={voices[voiceOfWeek(today, voices.length)]} kicker={words.voices} />
      <h2 className="bp-section">{words.fromJournals}</h2>
      <Stories of={edition.pages.journals} />
    </>
  );
}

/* ---- The owner's column ---- */

function PageEight() {
  const { ownColumn } = useDesk();
  return ownColumn ? <ColumnPage column={ownColumn} /> : <Teachers />;
}

function ColumnPage({ column }: { column: Column }) {
  const { columnDesk, columns, lang, words, openColumn, play } = useDesk();
  const [run, setRun] = useState(1);
  const text = columnText(column, lang);
  const wording = columnDesk[lang];
  const earlier = columns.filter((c) => c.id !== column.id && c.date <= column.date).slice(0, 6);
  return (
    <>
      <RunningHead n={COLUMN_PAGE} />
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
      <ColumnFrame column={column} lang={lang} onRun={setRun}
        onFilm={(id, title) => play({ id, title: { en: title, ko: title }, channel: wording.name })} />
      {run > 1 && <p className="bp-more"><button type="button" className="bp-film" onClick={() => openColumn(column.id)}>{words.readColumn}</button></p>}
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

/* ---- Groups and advertisements ---- */

function GroupEntry({ group }: { group: Group }) {
  const { lang, words } = useDesk();
  const out = { target: "_blank", rel: "noopener noreferrer" };
  return (
    <li>
      <h2>{group.name[lang]}</h2>
      <p className="bp-kicker">{group.place[lang]}</p>
      <PhotoBlock photo={group.photo} />
      <p>{group.about[lang]}</p>
      <dl>
        {group.give[lang] && <div><dt>{words.giving}</dt><dd>{group.give[lang]}</dd></div>}
        {(group.email || group.phone || group.address[lang]) && (
          <div>
            <dt>{words.contact}</dt>
            <dd>
              {group.email && <a href={`mailto:${group.email}`}>{group.email}</a>}
              {group.phone && <a href={`tel:${group.phone.replace(/[^+\d]/g, "")}`}>{group.phone}</a>}
              {group.address[lang] && <span>{group.address[lang]}</span>}
            </dd>
          </div>
        )}
      </dl>
      <p className="bp-group-links">
        {group.giveUrl && <a href={group.giveUrl} {...out} className="bp-film">{words.give}</a>}
        {group.url && <a href={group.url} {...out} className="bp-film">{words.visit}</a>}
      </p>
    </li>
  );
}

/** The newest groups stand in full; the ones before them by name, and open when touched. */
const GROUPS_IN_FULL = 3;

function Groups() {
  const { groups, lang, words } = useDesk();
  const [open, setOpen] = useState<string | null>(null);
  const group = groups.find((g) => g.key === open);
  return (
    <>
      <RunningHead n={10} />
      <ul className="bp-groups">{groups.slice(0, GROUPS_IN_FULL).map((g) => <GroupEntry key={g.key} group={g} />)}</ul>
      {groups.length > GROUPS_IN_FULL && (
        <section className="bp-more-groups">
          <h2>{words.moreGroups}</h2>
          <ul>
            {groups.slice(GROUPS_IN_FULL).map((g) => (
              <li key={g.key}><button type="button" onClick={() => setOpen(g.key)}><b>{g.name[lang]}</b> <span>{g.place[lang]}</span></button></li>
            ))}
          </ul>
        </section>
      )}
      <p className="bp-small">{words.groupsIntro}</p>
      {group && <GroupDialog group={group} onClose={() => setOpen(null)} />}
    </>
  );
}

function GroupDialog({ group, onClose }: { group: Group; onClose: () => void }) {
  const { lang, words } = useDesk();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (ref.current && !ref.current.open) ref.current.showModal();
  }, []);
  return (
    <dialog ref={ref} className="bp-dialog" onClose={onClose} aria-label={group.name[lang]}
      onClick={(e) => e.target === e.currentTarget && ref.current?.close()}>
      <div className="bp-clipping">
        <button type="button" className="bp-close" onClick={() => ref.current?.close()}>{words.close}</button>
        <ul className="bp-groups"><GroupEntry group={group} /></ul>
      </div>
    </dialog>
  );
}

function AdBox({ ad }: { ad: Ad }) {
  const { lang, words } = useDesk();
  const button = ad.url && ad.button[lang] && (
    ad.url.startsWith("/")
      ? <Link href={ad.url}>{ad.button[lang]}</Link>
      : <a href={ad.url} {...(ad.url.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer sponsored" } : {})}>{ad.button[lang]}</a>
  );
  return (
    <li className="bp-ad" data-size={ad.size}>
      <small>{ad.house ? words.houseAd : words.paidAd}</small>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {ad.image && <img src={ad.image} alt={ad.title[lang]} draggable={false} />}
      <h2>{ad.title[lang]}</h2>
      <p>{ad.text[lang]}</p>
      {button}
    </li>
  );
}

function Ads() {
  const { ads, words } = useDesk();
  return (
    <>
      <RunningHead n={11} />
      <ul className="bp-ads">{ads.map((ad) => <AdBox key={ad.key} ad={ad} />)}</ul>
      <p className="bp-small">{words.adNote}</p>
    </>
  );
}

/* ---- The last page ---- */

function Back() {
  const { edition, today, lang, words, verses, backPhoto } = useDesk();
  const verse = DAILY[todayIndex(new Date(`${today}T12:00:00`))];
  const edit = verses.find((v) => vercelStegaSplit(v.ref).cleaned === verse.ref.en);
  const films = Object.entries(edition.stories).filter(([, s]) => s.video).slice(0, 3);
  return (
    <>
      <RunningHead n={16} />
      <section className="bp-verse">
        <p className="bp-kicker">{words.verse}</p>
        <p className="bp-orig" lang={verse.lang} dir={verse.lang === "hbo" ? "rtl" : "ltr"}>{verse.orig}</p>
        <p className="bp-translation">{lang === "ko" ? edit?.ko || verse.ko : edit?.kjv || verse.kjv}</p>
        <p className="bp-ref">{(lang === "ko" && edit?.refKo) || verse.ref[lang]}</p>
      </section>
      <section className="bp-door">
        <h2><Link href="/bible">{words.bible}</Link></h2>
        <p>{words.bibleAbout}</p>
        <div>
          <div><h3><Link href="/bible/genesis/1">{words.hebrewBible}</Link></h3><p>{words.hebrewAbout}</p></div>
          <div><h3><Link href="/bible/matthew/1">{words.greekBible}</Link></h3><p>{words.greekAbout}</p></div>
        </div>
      </section>
      <PhotoBlock photo={backPhoto} />
      {films.length > 0 && (
        <section className="bp-pictures">
          <h2>{words.pictures}</h2>
          <ul className="bp-row bp-row-3">{films.map(([id, s]) => <li key={id}><FilmFrame film={s.video!} /></li>)}</ul>
        </section>
      )}
      <p className="bp-colophon">
        <strong>{words.colophon}</strong> {words.criterion} {words.colophonText} <Link href="/studio/structure/column" prefetch={false}>{words.editor}</Link>
      </p>
    </>
  );
}

/** Memoised: a page is drawn again only when what it shows changes, not each time a sheet is taken up. */
export const PAGES = [
  Front, news(2), news(3), news(4), news(5), filled(6, "theology"), Journals, PageEight,
  filled(9, "culture"), Groups, Ads, Catechism, Confession, Hebrew, Greek, Back,
].map((page) => memo(page));

/** The names on the bar, and the page each part begins on. */
export const PARTS: Array<{ name: keyof Words; page: number }> = [
  { name: "barNews", page: 1 }, { name: "barTheology", page: 6 }, { name: "barColumn", page: 8 }, { name: "barCulture", page: 9 },
  { name: "barGroups", page: 10 }, { name: "barAds", page: 11 }, { name: "barWestminster", page: 12 },
  { name: "barLanguages", page: 14 }, { name: "barBible", page: 16 },
];

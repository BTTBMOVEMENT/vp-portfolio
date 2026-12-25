"use client";

import { PortableText, type PortableTextComponents } from "@portabletext/react";
import { useEffect, useRef } from "react";
import type { Column, ColumnText as Written, Lang } from "./types";

const has = (t?: Written) => Boolean(t && (t.title || t.body?.length));

/** The column in the reader's language, or in the one it was written in. */
export function columnText(column: Column, lang: Lang): Written & { lang: Lang } {
  const other: Lang = lang === "en" ? "ko" : "en";
  const use = has(column[lang]) || !has(column[other]) ? lang : other;
  return { ...column[use], lang: use };
}

const youtubeId = (url = "") => url.match(/(?:youtu\.be\/|v=|\/(?:embed|shorts|live)\/)([\w-]{11})/)?.[1];

const components: PortableTextComponents = {
  block: {
    normal: ({ children }) => <p>{children}</p>,
    lead: ({ children }) => <p className="bp-c-lead">{children}</p>,
    h2: ({ children }) => <h3 className="bp-c-h2">{children}</h3>,
    h3: ({ children }) => <h4 className="bp-c-h3">{children}</h4>,
    blockquote: ({ children }) => <blockquote>{children}</blockquote>,
    shout: ({ children }) => <p className="bp-c-shout">{children}</p>,
    center: ({ children }) => <p className="bp-c-center">{children}</p>,
    verse: ({ children }) => <p className="bp-c-verse">{children}</p>,
  },
  marks: {
    underline: ({ children }) => <u>{children}</u>,
    highlight: ({ children }) => <mark>{children}</mark>,
    red: ({ children }) => <span className="bp-c-red">{children}</span>,
    large: ({ children }) => <span className="bp-c-large">{children}</span>,
    small: ({ children }) => <small>{children}</small>,
    link: ({ children, value }) => (
      <a href={value?.href} {...(/^https?:/.test(value?.href ?? "") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{children}</a>
    ),
  },
  types: {
    image: ({ value }) => value?.url ? (
      <figure className="bp-c-photo" data-tone={value.tone ?? "press"}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`${value.url}?w=1400&auto=format&fit=max&q=80`} alt={value.caption ?? ""} width={value.size?.width} height={value.size?.height} draggable={false} />
        {(value.caption || value.credit) && <figcaption>{value.caption} {value.credit && <small>{value.credit}</small>}</figcaption>}
      </figure>
    ) : null,
    columnFilm: ({ value }) => {
      const id = youtubeId(value?.url);
      return id ? (
        <figure className="bp-c-film">
          <a href={`https://www.youtube.com/watch?v=${id}`} target="_blank" rel="noopener noreferrer" data-film={id} data-film-place={id} title={value.caption}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" draggable={false} />
            <span aria-hidden>▶</span>
          </a>
          {value.caption && <figcaption>{value.caption}</figcaption>}
        </figure>
      ) : null;
    },
    columnRule: ({ value }) => <hr data-mark={value?.mark ?? "stars"} />,
  },
};

const withPlayers: PortableTextComponents = {
  ...components,
  types: {
    ...components.types,
    columnFilm: ({ value }) => {
      const id = youtubeId(value?.url);
      return id ? (
        <figure className="bp-c-film">
          <iframe src={`https://www.youtube-nocookie.com/embed/${id}?rel=0`} title={value.caption || "YouTube"} loading="lazy"
            allow="encrypted-media; picture-in-picture; fullscreen" referrerPolicy="strict-origin-when-cross-origin" />
          {value.caption && <figcaption>{value.caption}</figcaption>}
        </figure>
      ) : null;
    },
  },
};

export function ColumnBody({ column, lang, players = false }: { column: Column; lang: Lang; players?: boolean }) {
  const text = columnText(column, lang);
  return (
    <div className="bp-c-body" lang={text.lang} data-drop={column.dropCap ? "" : undefined}>
      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
      <PortableText value={(text.body ?? []) as any} components={players ? withPlayers : components} />
    </div>
  );
}

type Keyed = { _key?: string; listItem?: string };
type Pair = Partial<Record<Lang, Keyed[]>>;

/**
 * The paragraphs of both languages in pairs, or nothing when they do not answer to one another.
 * Columns from the newsroom carry the same key on a paragraph and its translation; a column
 * written in the Studio is paired by position when both texts have the same number of parts.
 */
export function columnPairs(column: Column): Pair[] | null {
  const ko = (column.ko?.body ?? []) as Keyed[];
  const en = (column.en?.body ?? []) as Keyed[];
  if (!ko.length || !en.length) return null;
  const answers = new Map(en.map((b) => [b._key, b]));
  const keyed = ko.every((b) => answers.has(b._key));
  if (!keyed && ko.length !== en.length) return null;
  const pairs: Pair[] = [];
  ko.forEach((b, i) => {
    const to = keyed ? answers.get(b._key)! : en[i];
    const last = pairs.at(-1);
    // a list stays one list, so its numbers run on
    if (b.listItem && last?.ko?.[0].listItem === b.listItem) {
      last.ko.push(b);
      last.en?.push(to);
    } else pairs.push({ ko: [b], en: [to] });
  });
  if (!keyed) return pairs;
  // what only the translation has, such as the notice on Scripture quotations, stands at the end
  const paired = new Set(ko.map((b) => b._key));
  return [...pairs, ...en.filter((b) => !paired.has(b._key)).map((b) => ({ en: [b] }))];
}

export const isPaired = (column: Column) => Boolean(!column.sample && column.ko?.title && column.en?.title && columnPairs(column));

/** The original and its translation, paragraph beside paragraph. */
export function ColumnSideBySide({ column, lang }: { column: Column; lang: Lang }) {
  const order: Lang[] = lang === "ko" ? ["ko", "en"] : ["en", "ko"];
  return (
    <div className="bp-c-pairs">
      {(columnPairs(column) ?? []).map((pair, i) => (
        <div key={i}>
          {order.map((l) => (
            <div key={l} className="bp-c-body" lang={l}>
              {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
              {pair[l] ? <PortableText value={pair[l] as any} components={withPlayers} /> : null}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

/**
 * The column as printed, in columns of a fixed height. `onRun` tells how many pages it would
 * fill, so the page can offer the whole text. On a narrow page it is simply printed whole.
 */
export function ColumnFrame({ column, lang, onRun, onFilm }: {
  column: Column; lang: Lang; onRun: (pages: number) => void; onFilm: (id: string, title: string) => void;
}) {
  const frame = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const run = el.firstElementChild as HTMLElement;
    const measure = () => {
      const page = run.clientWidth;
      const gap = parseFloat(getComputedStyle(run).columnGap) || 0;
      onRun(page ? Math.max(1, Math.ceil((run.scrollWidth - 2 + gap) / (page + gap))) : 1);
    };
    measure();
    document.fonts?.ready.then(measure);
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    el.querySelectorAll("img").forEach((img) => img.addEventListener("load", measure));
    return () => watch.disconnect();
  }, [column, lang, onRun]);
  /** A film in the text plays in the paper's own player. */
  const onClick = (e: React.MouseEvent) => {
    const film = (e.target as HTMLElement).closest<HTMLElement>("a[data-film]");
    if (!film?.dataset.film) return;
    e.preventDefault();
    onFilm(film.dataset.film, film.title || columnText(column, lang).title || "");
  };
  return (
    <div ref={frame} className="bp-c-frame" data-setting={column.setting ?? "two"} onClick={onClick}>
      <div className="bp-c-run"><ColumnBody column={column} lang={lang} /></div>
    </div>
  );
}

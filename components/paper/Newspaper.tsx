"use client";

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { createLeaf, type Leaf } from "./pageTurn";
import { DeskContext, PAGES } from "./Pages";
import StoryDialog from "./StoryDialog";
import type { Edition, Lang } from "./types";
import { useToday } from "./useToday";
import { WORDS } from "./words";

const WIDE = "(min-width: 1080px)";
const subscribeWide = (cb: () => void) => {
  const mq = window.matchMedia(WIDE);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

const COUNT = PAGES.length;
/** Which pages lie open. Spread: the front page alone, then 2–3, 4–5, then the back page alone. */
const pagesOf = (view: number, wide: boolean): [number | null, number | null] => {
  if (!wide) return [null, view];
  const left = view * 2 - 1;
  return [left >= 0 ? left : null, left + 1 < COUNT ? left + 1 : null];
};
const viewOf = (page: number, wide: boolean) => (wide ? Math.ceil(page / 2) : page);

type Turn = { from: number; to: number; leaf: Leaf; p: number; frame: number };

export default function Newspaper({ edition }: { edition: Edition }) {
  const wide = useSyncExternalStore(subscribeWide, () => window.matchMedia(WIDE).matches, () => true);
  const [lang, setLang] = useState<Lang>("ko");
  /** The page the reader is on. It survives a change between one page and a spread. */
  const [page, setPage] = useState(0);
  const [turning, setTurning] = useState<{ from: number; to: number } | null>(null);
  const [story, setStory] = useState<{ id: string; film: boolean } | null>(null);
  const [touched, setTouched] = useState(false);

  const today = useToday(edition.date);
  const words = WORDS[lang];
  const book = useRef<HTMLDivElement>(null);
  const turn = useRef<Turn | null>(null);

  const view = viewOf(page, wide);
  const last = viewOf(COUNT - 1, wide);

  // While a sheet is in the air, the pages under it are already the ones it uncovers.
  const low = turning ? Math.min(turning.from, turning.to) : view;
  const high = turning ? Math.max(turning.from, turning.to) : view;
  const shownLeft = pagesOf(low, wide)[0];
  const shownRight = pagesOf(high, wide)[1];

  const pageNode = (i: number | null) => (i === null ? null : book.current?.querySelector<HTMLElement>(`[data-page="${i}"]`) ?? null);

  /** Lifts the sheet between two neighbouring views. */
  const begin = useCallback((to: number) => {
    const el = book.current;
    if (!el || turn.current || to < 0 || to > last || to === view) return null;
    const forward = to > view;
    const a = Math.min(view, to);
    const b = Math.max(view, to);
    const front = pageNode(pagesOf(a, wide)[1]);
    const back = wide ? pageNode(pagesOf(b, wide)[0]) : null;
    if (!front) return null;
    const width = front.offsetWidth;
    const height = Math.max(front.offsetHeight, wide ? 0 : pageNode(b)?.offsetHeight ?? 0);
    const box = el.getBoundingClientRect();
    el.style.perspectiveOrigin = `${wide ? "50%" : "20%"} ${Math.round(window.innerHeight / 2 - box.top)}px`;
    const leaf = createLeaf({ book: el, front, back, left: wide ? width : 0, width, height, strips: wide ? 12 : 9, forward });
    const state: Turn = { from: view, to, leaf, p: forward ? 0 : 1, frame: 0 };
    leaf.set(state.p);
    turn.current = state;
    setTurning({ from: view, to });
    setTouched(true);
    return state;
  }, [last, view, wide]);

  /** Lets the sheet fall to one side. */
  const settle = useCallback((finish: boolean, ms: number) => {
    const state = turn.current;
    if (!state) return;
    const forward = state.to > state.from;
    const start = state.p;
    const end = finish === forward ? 1 : 0;
    const t0 = performance.now();
    const length = Math.max(220, ms * Math.abs(end - start));
    const ease = (t: number) => (start === 0 || start === 1 ? (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2) : 1 - (1 - t) ** 3);
    const step = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - t0) / length));
      state.p = start + (end - start) * ease(t);
      state.leaf.set(state.p);
      if (t < 1) {
        state.frame = requestAnimationFrame(step);
        return;
      }
      // The real page is shown first; the sheet is taken away once it has been painted.
      setTurning(null);
      if (finish) setPage(wide ? Math.max(0, state.to * 2 - 1) : state.to);
      requestAnimationFrame(() => requestAnimationFrame(() => {
        state.leaf.remove();
        if (turn.current === state) turn.current = null;
      }));
      const el = book.current;
      if (finish && el && el.getBoundingClientRect().top < -40) {
        window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 16, behavior: "smooth" });
      }
    };
    state.frame = requestAnimationFrame(step);
  }, [wide]);

  const go = useCallback((to: number) => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      if (to >= 0 && to <= last && !turn.current) setPage(wide ? Math.max(0, to * 2 - 1) : to);
      return;
    }
    if (begin(to)) settle(true, 1250);
  }, [begin, last, settle, wide]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (story) return;
      if (e.key === "ArrowRight") go(view + 1);
      if (e.key === "ArrowLeft") go(view - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, story, view]);

  // A sheet in the air belongs to one layout: drop it when the window changes shape.
  useEffect(() => () => {
    if (!turn.current) return;
    cancelAnimationFrame(turn.current.frame);
    turn.current.leaf.remove();
    turn.current = null;
    setTurning(null);
  }, [wide]);

  // One page at a time: the paper is as tall as the page being read.
  useLayoutEffect(() => {
    const el = book.current;
    if (!el) return;
    const fit = () => {
      const heights = [shownLeft, shownRight].map((i) => pageNode(i)?.offsetHeight ?? 0);
      el.style.minHeight = wide ? "" : `${Math.max(...heights, turning ? pageNode(low)?.offsetHeight ?? 0 : 0)}px`;
    };
    fit();
    const watch = new ResizeObserver(fit);
    el.querySelectorAll("[data-page]").forEach((n) => watch.observe(n));
    return () => watch.disconnect();
  }, [low, shownLeft, shownRight, turning, wide]);

  /* Turning by hand: the outer edges on a wide screen, a sideways swipe on a touch screen. */
  const hand = useRef<{ x: number; y: number; t: number; dir: 0 | 1 | -1; edge: number; width: number } | null>(null);

  const drag = {
    onPointerDown: (e: React.PointerEvent) => {
      const edge = (e.target as HTMLElement).closest<HTMLElement>("[data-edge]");
      if (turn.current || (!edge && e.pointerType === "mouse")) return;
      hand.current = { x: e.clientX, y: e.clientY, t: performance.now(), dir: 0, edge: Number(edge?.dataset.edge ?? 0), width: book.current?.offsetWidth ?? 1 };
      if (edge) e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove: (e: React.PointerEvent) => {
      const h = hand.current;
      if (!h) return;
      const dx = e.clientX - h.x;
      if (!h.dir) {
        if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(e.clientY - h.y) * 1.4) return;
        const dir = dx < 0 ? 1 : -1;
        if (!begin(view + dir)) {
          hand.current = null;
          return;
        }
        h.dir = dir;
        e.currentTarget.setPointerCapture(e.pointerId);
      }
      const state = turn.current;
      if (!state) return;
      const moved = Math.min(1, Math.max(0, (-dx * h.dir) / (h.width * 0.92)));
      state.p = h.dir > 0 ? moved : 1 - moved;
      state.leaf.set(state.p);
    },
    onPointerUp: (e: React.PointerEvent) => {
      const h = hand.current;
      hand.current = null;
      if (!h) return;
      if (h.dir) {
        const moved = (-(e.clientX - h.x) * h.dir) / h.width;
        const quick = performance.now() - h.t < 350 && moved > 0.06;
        settle(moved > 0.28 || quick, 900);
        return;
      }
      if (h.edge) go(view + h.edge); // a plain click on the edge
    },
    onPointerCancel: () => {
      if (hand.current?.dir) settle(false, 700);
      hand.current = null;
    },
  };

  const desk = useMemo(() => ({
    edition, today, lang, words,
    open: (id: string, film = false) => setStory({ id, film }),
    goTo: (n: number) => go(viewOf(n - 1, wide)),
  }), [edition, go, lang, today, wide, words]);

  const closed = wide ? (view === 0 ? "front" : view === last ? "back" : "open") : "open";
  // The paper slides to the middle of the desk while it opens or closes.
  const target = turning ? (wide ? (turning.to === 0 ? "front" : turning.to === last ? "back" : "open") : "open") : closed;

  return (
    <DeskContext.Provider value={desk}>
      <main className="bp-desk" lang={lang} data-lang={lang}>
        <div className="bp-stage" {...drag}>
          <div ref={book} className="bp-book" data-wide={wide} data-lies={target} data-turning={turning ? "" : undefined}>
            {PAGES.map((Page, i) => {
              const shown = i === shownLeft || i === shownRight;
              return (
                <section key={i} className="bp-page" data-page={i} data-side={i % 2 ? "left" : "right"} data-shown={shown ? "" : undefined}
                  aria-label={`${words.page(i + 1)} ${words.pages[i]}`} inert={!shown}>
                  <Page active={shown} />
                </section>
              );
            })}
            {wide && view > 0 && !turning && <button type="button" className="bp-edge" data-edge="-1" aria-label={words.prev} onKeyDown={(e) => e.key === "Enter" && go(view - 1)} />}
            {wide && view < last && !turning && <button type="button" className="bp-edge" data-edge="1" aria-label={words.next} onKeyDown={(e) => e.key === "Enter" && go(view + 1)} />}
          </div>
        </div>

        <nav className="bp-bar" aria-label={words.inside}>
          <button type="button" onClick={() => go(view - 1)} disabled={view === 0} aria-label={words.prev}>←</button>
          <ol>
            {words.pages.map((name, i) => (
              <li key={name}>
                <button type="button" aria-current={i === pagesOf(view, wide)[0] || i === pagesOf(view, wide)[1] ? "page" : undefined}
                  onClick={() => go(viewOf(i, wide))}>
                  <b>{i + 1}</b><span>{name}</span>
                </button>
              </li>
            ))}
          </ol>
          <button type="button" onClick={() => go(view + 1)} disabled={view === last} aria-label={words.next}>→</button>
          <Link href="/bible">{words.bibleShort}</Link>
          <button type="button" className="bp-lang" lang={lang === "ko" ? "en" : "ko"} onClick={() => setLang(lang === "ko" ? "en" : "ko")}>
            {lang === "ko" ? "English" : "한국어"}
          </button>
        </nav>
        {!touched && <p className="bp-hint">{wide ? words.hint : words.swipe}</p>}
        {story && <StoryDialog key={story.id} id={story.id} film={story.film} onClose={() => setStory(null)} />}
      </main>
    </DeskContext.Provider>
  );
}

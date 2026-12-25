"use client";

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import ColumnDialog from "./ColumnDialog";
import { cornerFor, createFold, reachable, type Fold, type Point, type Sheet } from "./pageTurn";
import { DeskContext, PAGES } from "./Pages";
import StoryDialog from "./StoryDialog";
import type { ColumnDesk, Column, Edition, Lang } from "./types";
import { useToday } from "./useToday";
import { WORDS } from "./words";

const WIDE = "(min-width: 1080px)";
const subscribeWide = (cb: () => void) => {
  const mq = window.matchMedia(WIDE);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

const COUNT = PAGES.length;
/** Which pages lie open. Spread: the front page alone, then 2–3, 4–5, 6–7, then the back page alone. */
const pagesOf = (view: number, wide: boolean): [number | null, number | null] => {
  if (!wide) return [null, view];
  const left = view * 2 - 1;
  return [left >= 0 ? left : null, left + 1 < COUNT ? left + 1 : null];
};
const viewOf = (page: number, wide: boolean) => (wide ? Math.ceil(page / 2) : page);

type Turn = {
  from: number;
  to: number;
  fold: Fold;
  sheet: Sheet;
  spine: number;
  mirror: boolean;
  /** One page at a time, going back: the sheet comes in from the left instead of leaving to it. */
  returning: boolean;
  pos: Point;
  target: Point;
  /** Which way the sheet was falling when it was let go. */
  finish: boolean;
  /** How far the paper lies from the middle of the desk before and after, in % of its width. */
  slide: [number, number];
  frame: number;
  done?: boolean;
};

type Hand = {
  /** Where it took the paper, and where it is now. */
  x: number;
  y: number;
  nowX: number;
  nowY: number;
  /** Speed sideways, in px per ms. */
  speed: number;
  lastX: number;
  lastT: number;
  mode: "" | "turn" | "catch" | "scroll";
  edge: number;
  scroll: number;
  from: Point;
  /** Between the hand and the paper it holds, when it took hold beside the sheet. */
  offset: number;
};

export default function Newspaper({ edition, columnDesk, columns, startPage }: {
  edition: Edition; columnDesk: ColumnDesk; columns: Column[]; startPage: number;
}) {
  const wide = useSyncExternalStore(subscribeWide, () => window.matchMedia(WIDE).matches, () => true);
  const [lang, setLang] = useState<Lang>("en");
  /** The page the reader is on. It survives a change between one page and a spread. */
  const [page, setPage] = useState(startPage);
  const [turning, setTurning] = useState<{ from: number; to: number } | null>(null);
  const [story, setStory] = useState<{ id: string; film: boolean } | null>(null);
  const [column, setColumn] = useState<string | null>(null);
  /** How many pages the column runs over: 1, 2, or 3 when even two are not enough. */
  const [columnRun, setColumnRun] = useState(1);
  const [touched, setTouched] = useState(false);

  const today = useToday(edition.date);
  const words = WORDS[lang];
  const book = useRef<HTMLDivElement>(null);
  const turn = useRef<Turn | null>(null);
  const hand = useRef<Hand | null>(null);
  const glide = useRef(0);

  const view = viewOf(page, wide);
  const last = viewOf(COUNT - 1, wide);

  // While a sheet is in the air, the pages under it are already the ones it uncovers.
  const low = turning ? Math.min(turning.from, turning.to) : view;
  const high = turning ? Math.max(turning.from, turning.to) : view;
  const shownLeft = pagesOf(low, wide)[0];
  const shownRight = pagesOf(high, wide)[1];

  const pageNode = (i: number | null) => (i === null ? null : book.current?.querySelector<HTMLElement>(`[data-page="${i}"]`) ?? null);

  /** Takes hold of the sheet between two neighbouring views, at the height of the hand. */
  const begin = useCallback((to: number, handX?: number, handY?: number) => {
    const el = book.current;
    if (!el || turn.current || to < 0 || to > last || to === view) return null;
    const forward = to > view;
    const mirror = wide && !forward;
    const returning = !wide && !forward;
    const a = Math.min(view, to);
    const b = Math.max(view, to);
    const right = pageNode(pagesOf(a, wide)[1]);
    const left = wide ? pageNode(pagesOf(b, wide)[0]) : null;
    const up = mirror ? left : right;
    if (!up) return null;

    const box = el.getBoundingClientRect();
    const width = up.offsetWidth;
    const top = Math.max(0, -box.top);
    const height = Math.max(200, Math.min(up.offsetHeight, window.innerHeight - box.top) - top);
    const spine = wide ? width : 0;
    const y = handY === undefined ? height : handY - box.top - top;
    const sheet: Sheet = { width, height, corner: { x: width, y: y > height * 0.4 ? height : 0 }, radius: Math.min(36, width * 0.055) };
    const side = mirror ? -1 : 1;
    const held = { x: handX === undefined ? width : Math.min(width, Math.max(width * 0.45, (handX - box.left - spine) * side)), y };
    const fold = createFold({ book: el, up, down: mirror ? right : left, spine, top, sheet, mirror, slices: wide ? 4 : 3, held });
    const pos = returning ? { x: -width, y: sheet.corner.y } : { ...sheet.corner };
    const slideOf = (v: number) => (!wide ? 0 : v === 0 ? -25 : v === last ? 25 : 0);
    const state: Turn = { from: view, to, fold, sheet, spine, mirror, returning, pos, target: pos, finish: true, slide: [slideOf(view), slideOf(to)], frame: 0 };
    fold.set(pos);
    turn.current = state;
    setTurning({ from: view, to });
    setTouched(true);
    return state;
  }, [last, view, wide]);

  /** Shows the sheet where it is, and slides the paper on the desk as it opens or closes. */
  const place = useCallback((state: Turn, p: Point) => {
    state.pos = reachable(state.sheet, p);
    state.fold.set(state.pos);
    const w = state.sheet.width;
    const part = (state.returning ? w + state.pos.x : w - state.pos.x) / (2 * w);
    if (book.current) book.current.style.translate = `${state.slide[0] + (state.slide[1] - state.slide[0]) * part}% 0`;
  }, []);

  /** Where the hand wants the corner of the sheet to be. */
  const aim = useCallback((state: Turn) => {
    const h = hand.current;
    const box = book.current?.getBoundingClientRect();
    if (!h || !box) return;
    const side = state.mirror ? -1 : 1;
    const { width, height, corner } = state.sheet;
    const dx = h.nowX - h.x;
    const dy = h.nowY - h.y;
    if (h.mode === "catch") {
      state.target = { x: h.from.x + dx * side * 1.4, y: h.from.y + dy };
    } else if (state.returning) {
      const x = Math.min(width, -width + Math.max(0, dx) * 2.1);
      const lift = Math.sin((Math.PI * (x + width)) / (2 * width));
      state.target = { x, y: corner.y + (dy * 0.5 - (corner.y ? 1 : -1) * height * 0.24) * lift };
    } else {
      // measured against the paper itself, which may be sliding on the desk
      const x = (h.nowX + h.offset - box.left - state.spine) * side;
      state.target = cornerFor(state.sheet, h.from, { x, y: h.from.y + dy });
    }
    state.target = reachable(state.sheet, state.target);
  }, []);

  /** The sheet follows the hand with a little weight of its own. */
  const follow = useCallback((state: Turn) => {
    cancelAnimationFrame(state.frame);
    let before = performance.now();
    const step = (now: number) => {
      const k = 1 - Math.exp(-(now - before) / 42);
      before = now;
      aim(state);
      place(state, {
        x: state.pos.x + (state.target.x - state.pos.x) * k,
        y: state.pos.y + (state.target.y - state.pos.y) * k,
      });
      state.frame = requestAnimationFrame(step);
    };
    state.frame = requestAnimationFrame(step);
  }, [aim, place]);

  /** Lets the sheet fall to one side. */
  const settle = useCallback((finish: boolean, ms: number) => {
    const state = turn.current;
    if (!state || state.done) return;
    cancelAnimationFrame(state.frame);
    state.finish = finish;
    const { width, height, corner } = state.sheet;
    const start = state.pos;
    const end = { x: finish !== state.returning ? -width : width, y: corner.y };
    const part = Math.abs(end.x - start.x) / (2 * width);
    const rest = part > 0.98;
    const length = ms * (0.3 + 0.7 * part);
    const arc = (corner.y ? -1 : 1) * height * (rest ? 0.3 : 0.1) * part;
    const t0 = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - t0) / length));
      const e = rest ? (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2) : 1 - (1 - t) ** 3;
      place(state, {
        x: start.x + (end.x - start.x) * e,
        y: start.y + (end.y - start.y) * e + arc * Math.sin(Math.PI * e),
      });
      if (t < 1) {
        state.frame = requestAnimationFrame(step);
        return;
      }
      // The real page is shown first; the sheet is taken away once it has been painted.
      state.done = true;
      setTurning(null);
      if (finish) setPage(wide ? Math.max(0, state.to * 2 - 1) : state.to);
      requestAnimationFrame(() => requestAnimationFrame(() => {
        state.fold.remove();
        book.current?.style.removeProperty("translate");
        if (turn.current === state) turn.current = null;
      }));
      const el = book.current;
      if (finish && el && el.getBoundingClientRect().top < -40) {
        window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 16, behavior: "smooth" });
      }
    };
    state.frame = requestAnimationFrame(step);
  }, [place, wide]);

  const go = useCallback((to: number) => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      if (to >= 0 && to <= last && !turn.current) setPage(wide ? Math.max(0, to * 2 - 1) : to);
      return;
    }
    if (begin(to)) settle(true, 1150);
  }, [begin, last, settle, wide]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (story || column) return;
      if (e.key === "ArrowRight") go(view + 1);
      if (e.key === "ArrowLeft") go(view - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [column, go, story, view]);

  // A sheet in the air belongs to one layout: drop it when the window changes shape.
  useEffect(() => () => {
    if (!turn.current) return;
    cancelAnimationFrame(turn.current.frame);
    turn.current.fold.remove();
    book.current?.style.removeProperty("translate");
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

  /*
   * The paper can be taken anywhere. Pulled sideways, it turns from the place it was taken;
   * pulled up or down with the mouse, the whole paper slides on the desk.
   */

  const drag = {
    onDragStart: (e: React.DragEvent) => e.preventDefault(),
    onPointerDown: (e: React.PointerEvent) => {
      if (!e.isPrimary || e.button !== 0) return;
      cancelAnimationFrame(glide.current);
      const state = turn.current;
      if (state?.done) return;
      const edge = (e.target as HTMLElement).closest<HTMLElement>("[data-edge]");
      hand.current = {
        x: e.clientX, y: e.clientY, nowX: e.clientX, nowY: e.clientY, offset: 0, speed: 0, lastX: e.clientX, lastT: performance.now(),
        mode: "", edge: Number(edge?.dataset.edge ?? 0), scroll: window.scrollY, from: { x: 0, y: 0 },
      };
      if (state) {
        // caught in the air
        hand.current.mode = "catch";
        hand.current.from = { ...state.pos };
        state.target = { ...state.pos };
        follow(state);
        e.currentTarget.setPointerCapture(e.pointerId);
      }
    },
    onPointerMove: (e: React.PointerEvent) => {
      const h = hand.current;
      if (!h) return;
      h.nowX = e.clientX;
      h.nowY = e.clientY;
      const dx = e.clientX - h.x;
      const dy = e.clientY - h.y;
      const now = performance.now();
      if (now > h.lastT) {
        const pull = h.mode === "scroll" ? e.clientY : e.clientX;
        h.speed = h.speed * 0.6 + ((pull - h.lastX) / (now - h.lastT)) * 0.4;
        h.lastX = pull;
        h.lastT = now;
      }

      if (!h.mode) {
        if (Math.hypot(dx, dy) < 6) return;
        if (Math.abs(dy) > Math.abs(dx) * 1.2) {
          if (e.pointerType !== "mouse") return;
          h.mode = "scroll";
          h.speed = 0;
          h.lastX = e.clientY;
          e.currentTarget.setPointerCapture(e.pointerId);
        } else {
          const state = begin(view + (dx < 0 ? 1 : -1), h.x, h.y);
          if (!state) {
            hand.current = null;
            return;
          }
          h.mode = "turn";
          const box = book.current!.getBoundingClientRect();
          const top = Math.max(0, -box.top);
          const x = (h.x - box.left - state.spine) * (state.mirror ? -1 : 1);
          h.from = { x: x > 0 ? Math.min(x, state.sheet.width) : state.sheet.width * 0.9, y: h.y - box.top - top };
          h.offset = (h.from.x - x) * (state.mirror ? -1 : 1);
          e.currentTarget.setPointerCapture(e.pointerId);
          follow(state);
        }
      }

      if (h.mode === "scroll") {
        window.scrollTo({ top: h.scroll - dy, behavior: "instant" });
        return;
      }
    },
    onPointerUp: (e: React.PointerEvent) => {
      const h = hand.current;
      hand.current = null;
      if (!h) return;
      const idle = performance.now() - h.lastT > 90;
      if (h.mode === "scroll") {
        let speed = idle ? 0 : h.speed;
        let before = performance.now();
        const roll = (now: number) => {
          window.scrollBy({ top: -speed * (now - before), behavior: "instant" });
          speed *= Math.exp(-(now - before) / 320);
          before = now;
          if (Math.abs(speed) > 0.02) glide.current = requestAnimationFrame(roll);
        };
        glide.current = requestAnimationFrame(roll);
        return;
      }
      const state = turn.current;
      if (h.mode && state) {
        if (h.mode === "catch" && Math.abs(e.clientX - h.x) < 6) {
          settle(state.finish, 900);
          return;
        }
        // speed towards the side where the turn is complete
        const speed = idle ? 0 : h.speed * (state.to > state.from ? -1 : 1);
        const w = state.sheet.width;
        const done = (state.returning ? w + state.pos.x : w - state.pos.x) / (2 * w);
        settle(speed > 0.3 || (speed > -0.3 && done > 0.36), 900);
        return;
      }
      if (h.edge) go(view + h.edge); // a plain click on the edge
    },
    onPointerCancel: () => {
      const h = hand.current;
      hand.current = null;
      if (h && turn.current && h.mode !== "scroll") settle(turn.current.finish && h.mode === "catch", 700);
    },
  };

  const desk = useMemo(() => ({
    edition, today, lang, words, columnDesk, columns, columnRun, setColumnRun,
    openColumn: (id: string) => setColumn(id),
    open: (id: string, film = false) => setStory({ id, film }),
    goTo: (n: number) => go(viewOf(n - 1, wide)),
  }), [columnDesk, columnRun, columns, edition, go, lang, today, wide, words]);

  const closed = wide ? (view === 0 ? "front" : view === last ? "back" : "open") : "open";

  return (
    <DeskContext.Provider value={desk}>
      <main className="bp-desk" lang={lang} data-lang={lang}>
        <div className="bp-stage" {...drag}>
          <div ref={book} className="bp-book" data-wide={wide} data-lies={closed} data-turning={turning ? "" : undefined}>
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
          <Link href="/bible"><span className="bp-long">{words.bibleShort[0]}</span>{words.bibleShort[1]}</Link>
          <button type="button" className="bp-lang" lang={lang === "ko" ? "en" : "ko"} onClick={() => setLang(lang === "ko" ? "en" : "ko")}>
            {lang === "ko" ? "English" : "한국어"}
          </button>
        </nav>
        {!touched && <p className="bp-hint">{wide ? words.hint : words.swipe}</p>}
        {column && <ColumnDialog key={column} id={column} onClose={() => setColumn(null)} />}
        {story && <StoryDialog key={story.id} id={story.id} film={story.film} onClose={() => setStory(null)} />}
      </main>
    </DeskContext.Provider>
  );
}

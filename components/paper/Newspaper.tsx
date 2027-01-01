"use client";

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import ArchiveDialog from "./ArchiveDialog";
import ColumnDialog from "./ColumnDialog";
import { cornerFor, createFold, pieceOf, reachable, type Fold, type Point, type Sheet } from "./pageTurn";
import { DeskContext, pageName, PAGES, PARTS, StudyDesk } from "./Pages";
import PageSlider from "./PageSlider";
import Player, { placeOf } from "./Player";
import StoryDialog from "./StoryDialog";
import type { PaperText } from "../../sanity/paperText";
import type { ColumnDesk, Column, Film, Lang, Paper, VerseWording } from "./types";
import { useFresh } from "./useFresh";
import { dayWritten, useOnReader, useToday } from "./useToday";
import { fill, wordsIn } from "./words";

const WIDE = "(min-width: 1080px)";
const subscribeWide = (cb: () => void) => {
  const mq = window.matchMedia(WIDE);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

/** On a touch screen a pull counts as sideways up to about 59° from level, because a corner is pulled up and across. */
const STEEPEST_PULL = { touch: 1 / 0.6, mouse: 1.2 };
/** At the top of the page a downward pull has nothing to scroll, so nearly all of them (to about 74°) take the paper. */
const STEEPEST_AT_TOP = 3.5;
const downAtTop = (dy: number) => dy > 0 && window.scrollY <= 0;

const COUNT = PAGES.length;
/** Which pages lie open. Spread: the front page alone, then 2–3, 4–5 and so on, then the back page alone. */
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
  /** Where the paper lay on the screen when it was taken. */
  left: number;
  frame: number;
  /** The page that was asked for, when it was one of the two on a spread. */
  goal?: number;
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

/** Carried from one paper to the next. Every visit begins in English. */
let chosenLang: Lang = "en";

export default function Newspaper({ build, paper, text, columnDesk, columns, askedColumn, verses, startPage }: {
  build: string; paper: Paper; text: PaperText; columnDesk: ColumnDesk; columns: Column[]; askedColumn?: string; verses: VerseWording[]; startPage: number;
}) {
  const wide = useSyncExternalStore(subscribeWide, () => window.matchMedia(WIDE).matches, () => true);
  const [lang, setLang] = useState<Lang>(chosenLang);
  /** The page the reader is on. It survives a change between one page and a spread. */
  const [page, setPage] = useState(startPage);
  const [turning, setTurning] = useState<{ from: number; to: number; /** The page the slider names meanwhile, when one was asked for. */ goal?: number } | null>(null);
  const [story, setStory] = useState<string | null>(null);
  const [column, setColumn] = useState<string | null>(null);
  /** The films played so far, the one in the player, and whether the player has moved above the paper. */
  const [films, setFilms] = useState<Film[]>([]);
  const [film, setFilm] = useState<string | null>(null);
  const [docked, setDocked] = useState(false);
  const [dockHeight, setDockHeight] = useState(0);
  /** Room kept for the player above the paper. It changes only while the paper lies still. */
  const [room, setRoom] = useState(0);
  const [archive, setArchive] = useState(false);
  const [contents, setContents] = useState(false);
  const [touched, setTouched] = useState(false);

  const now = useToday(paper.edition.date);
  const today = paper.archived ? paper.edition.date : now;
  const words = useMemo(() => wordsIn(text, lang), [lang, text]);
  // A column is printed only in the paper of its own day, or when a link asks for it by name.
  const onReader = useOnReader();
  const dated = useMemo(() => columns.map((c) => (onReader ? { ...c, date: dayWritten(c.date) } : c)), [columns, onReader]);
  const ownColumn = dated.find((c) => c.id === askedColumn) ?? (onReader ? dated.find((c) => c.date === today) : undefined);
  const stage = useRef<HTMLDivElement>(null);
  const book = useRef<HTMLDivElement>(null);
  const turn = useRef<Turn | null>(null);
  const hand = useRef<Hand | null>(null);
  const glide = useRef(0);
  /** A page asked for while a sheet was still in the air. */
  const asked = useRef<number | null>(null);

  // Reading matter held open or a film that plays is not taken out of the reader's hand.
  useFresh(build, Boolean(film || story || column || archive));

  if (!turning && room !== dockHeight) setRoom(dockHeight);

  const view = viewOf(page, wide);
  const last = viewOf(COUNT - 1, wide);

  // While a sheet is in the air, the pages under it are already the ones it uncovers.
  const low = turning ? Math.min(turning.from, turning.to) : view;
  const high = turning ? Math.max(turning.from, turning.to) : view;
  const shownLeft = pagesOf(low, wide)[0];
  const shownRight = pagesOf(high, wide)[1];
  // The pages next to these wait underneath, already drawn, so that a turn never has to wait for them.
  // Under the last sheet there is only the desk, and nothing may wait there while it is being turned.
  const [here, there] = turning ? [shownLeft, shownRight] : pagesOf(view, wide);
  const waiting = [view - 1, view + 1].filter((v) => v >= 0 && v <= last).flatMap((v) => {
    const [l, r] = pagesOf(v, wide);
    return [here === null ? null : l, there === null ? null : r];
  });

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
    const right = pieceOf(pageNode(pagesOf(a, wide)[1]));
    const left = pieceOf(wide ? pageNode(pagesOf(b, wide)[0]) : el.querySelector<HTMLElement>("[data-bare]"));
    const up = mirror ? left : right;
    const down = mirror ? right : left;
    if (!up || !down) return null;

    const box = el.getBoundingClientRect();
    const width = up.page.offsetWidth;
    const top = Math.max(0, dockHeight - box.top); // what lies under the film player is out of reach
    const height = Math.max(200, Math.min(up.page.offsetHeight, window.innerHeight - box.top) - top);
    const spine = wide ? width : 0;
    const y = handY === undefined ? height : handY - box.top - top;
    const sheet: Sheet = { width, height, corner: { x: width, y: y > height * 0.4 ? height : 0 }, radius: Math.min(36, width * 0.055) };
    const side = mirror ? -1 : 1;
    const held = { x: handX === undefined ? width : Math.min(width, Math.max(width * 0.45, (handX - box.left - spine) * side)), y };
    // before the sheet leaves the paper: a paper that closes up, even for a moment, makes the window scroll
    el.style.minHeight = `${el.offsetHeight}px`;
    const fold = createFold({ book: el, up, down, spine, top, sheet, mirror, held });
    const pos = returning ? { x: -width, y: sheet.corner.y } : { ...sheet.corner };
    const slideOf = (v: number) => (!wide ? 0 : v === 0 ? -25 : v === last ? 25 : 0);
    const state: Turn = { from: view, to, fold, sheet, spine, mirror, returning, pos, target: pos, finish: true, slide: [slideOf(view), slideOf(to)], left: box.left, frame: 0 };
    fold.set(pos);
    turn.current = state;
    setTurning({ from: view, to });
    setTouched(true);
    setDocked(true); // a film that is playing stays above the paper from here on
    return state;
  }, [dockHeight, last, view, wide]);

  /** Shows the sheet where it is, and slides the paper on the desk as it opens or closes. */
  const place = useCallback((state: Turn, p: Point) => {
    state.pos = reachable(state.sheet, p);
    state.fold.set(state.pos);
    if (state.slide[0] === state.slide[1]) return;
    const w = state.sheet.width;
    const part = (state.returning ? w + state.pos.x : w - state.pos.x) / (2 * w);
    if (book.current) book.current.style.translate = `${state.slide[0] + (state.slide[1] - state.slide[0]) * part}% 0`;
  }, []);

  /** Where the hand wants the corner of the sheet to be. */
  const aim = useCallback((state: Turn) => {
    const h = hand.current;
    if (!h || !book.current) return;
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
      const paperLeft = state.slide[0] === state.slide[1] ? state.left : book.current.getBoundingClientRect().left;
      const x = (h.nowX + h.offset - paperLeft - state.spine) * side;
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
      // The new page and the end of the fold have to land in the same frame.
      state.done = true;
      flushSync(() => {
        setTurning(null);
        if (finish) setPage(state.goal ?? (wide ? Math.max(0, state.to * 2 - 1) : state.to));
      });
      state.fold.remove();
      book.current?.style.removeProperty("translate");
      turn.current = null;
      const el = book.current;
      if (finish && el && el.getBoundingClientRect().top < dockHeight - 40) {
        window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - dockHeight - 16, behavior: "smooth" });
      }
    };
    state.frame = requestAnimationFrame(step);
  }, [dockHeight, place, wide]);

  /** Opens the paper at a view. The slider also says which page it was, and does not wait as long. */
  const go = useCallback((to: number, goal?: number) => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      if (to >= 0 && to <= last && !turn.current) {
        setPage(goal ?? (wide ? Math.max(0, to * 2 - 1) : to));
        setDocked(true);
      }
      return;
    }
    if (goal !== undefined && turn.current) {
      asked.current = goal;
      setTurning((t) => t && { ...t, goal });
      return;
    }
    if (goal !== undefined && to === view) return setPage(goal);
    const state = begin(to);
    if (!state) return;
    state.goal = goal;
    setTurning({ from: view, to, goal: goal ?? (wide ? Math.max(0, to * 2 - 1) : to) });
    settle(true, goal === undefined ? 1150 : 750);
  }, [begin, last, settle, view, wide]);

  // the page asked for in the meantime, once the sheet has landed
  useEffect(() => {
    if (turning || asked.current === null) return;
    const frame = requestAnimationFrame(() => {
      const next = asked.current;
      asked.current = null;
      if (next !== null) go(viewOf(next, wide), next);
    });
    return () => cancelAnimationFrame(frame);
  }, [go, turning, wide]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (story || column || archive) return;
      if (e.key === "ArrowRight") go(view + 1);
      if (e.key === "ArrowLeft") go(view - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [archive, column, go, story, view]);

  // A sheet in the air belongs to one layout: drop it when the window changes shape.
  useEffect(() => () => {
    if (!turn.current) return;
    cancelAnimationFrame(turn.current.frame);
    turn.current.fold.remove();
    book.current?.style.removeProperty("translate");
    turn.current = null;
    setTurning(null);
  }, [wide]);

  const play = useCallback((next: Film) => {
    setFilms((list) => (list.some((f) => f.id === next.id) ? list : [...list, next]));
    setFilm(next.id);
    // the first film plays where it is printed; later ones go to the player that is already up
    setDocked((up) => (film && up) || !placeOf(book.current, next.id));
  }, [film]);
  const closePlayer = () => {
    setFilms([]);
    setFilm(null);
    setDocked(false);
  };
  const removeFilm = (id: string) => {
    const at = films.findIndex((f) => f.id === id);
    const rest = films.filter((f) => f.id !== id);
    if (!rest.length) return closePlayer();
    setFilms(rest);
    if (film === id) setFilm(rest[Math.min(at, rest.length - 1)].id);
  };

  // One page at a time: the paper is as tall as the page being read.
  useLayoutEffect(() => {
    const el = book.current;
    if (!el) return;
    const fit = () => {
      // a sheet that was taken this instant: the page counts below are still those of the paper at rest
      if (!turning && turn.current && !turn.current.done) return;
      const heights = [shownLeft, shownRight].map((i) => pageNode(i)?.offsetHeight ?? 0);
      // the pages in the air have left the paper, which must not close up behind them
      if (turning) el.querySelectorAll<HTMLElement>("[data-turned] [data-page]").forEach((n) => heights.push(n.offsetHeight));
      // One page at a time, a longer page would look out under the foot of the sheet that is leaving.
      // It shows its full length once the sheet is gone.
      const leaving = !wide && turning && turning.to > turning.from ? pageNode(turning.from)?.offsetHeight : undefined;
      el.style.setProperty("--uncovered", leaving ? `${Math.min(...heights.filter(Boolean))}px` : "auto");
      const tallest = leaving ?? Math.max(...heights);
      el.style.minHeight = wide ? (turning ? `${tallest}px` : "") : `${tallest}px`;
      // a waiting page must not look out from under a shorter one
      el.style.setProperty("--least", `${Math.min(...heights.filter(Boolean), tallest)}px`);
    };
    fit();
    const watch = new ResizeObserver(fit);
    el.querySelectorAll("[data-page]").forEach((n) => watch.observe(n));
    return () => watch.disconnect();
  }, [shownLeft, shownRight, turning, wide]);

  /*
   * The paper can be taken anywhere. Pulled sideways, it turns from the place it was taken;
   * pulled up or down with the mouse, the whole paper slides on the desk.
   */

  // `touch-action: pan-y` hands every slanting pull to the browser, which scrolls and cancels the
  // turn. Once the paper is held, the browser is told to leave the finger alone. React's own touch
  // listeners are passive and cannot do that.
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const keep = (e: TouchEvent) => {
      const h = hand.current;
      if (!h || !e.cancelable) return;
      const held = h.mode === "turn" || h.mode === "catch";
      // or the browser answers a pull from the top corner with its own "pull to refresh"
      if (held || (!h.mode && downAtTop(e.touches[0].clientY - h.y))) e.preventDefault();
    };
    el.addEventListener("touchmove", keep, { passive: false });
    return () => el.removeEventListener("touchmove", keep);
  }, []);

  const drag = {
    onDragStart: (e: React.DragEvent) => e.preventDefault(),
    // a finger resting on a link before it pulls would otherwise open the browser's link menu
    onContextMenu: (e: React.MouseEvent) => {
      if ((e.nativeEvent as PointerEvent).pointerType === "touch") e.preventDefault();
    },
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
        const steepest = e.pointerType === "mouse" ? STEEPEST_PULL.mouse : downAtTop(dy) ? STEEPEST_AT_TOP : STEEPEST_PULL.touch;
        if (Math.abs(dy) > Math.abs(dx) * steepest) {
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
          const top = Math.max(0, dockHeight - box.top);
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
        // a thumb has a short reach: a small pull or a quick flick is enough
        const [flick, far] = e.pointerType === "mouse" ? [0.3, 0.36] : [0.15, 0.18];
        settle(speed > flick || (speed > -flick && done > far), 900);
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

  // Kept out of the pages' context: it changes at every turn, and would have all sixteen drawn again.
  const latestGo = useRef(go);
  useEffect(() => { latestGo.current = go; }, [go]);
  const desk = useMemo(() => ({
    ...paper, today, lang, words, columnDesk, columns: dated, ownColumn, verses, play, film: film ?? undefined,
    switchLang: () => setLang(chosenLang = lang === "ko" ? "en" : "ko"),
    openColumn: (id: string) => setColumn(id),
    openArchive: () => setArchive(true),
    open: (id: string) => setStory(id),
    goTo: (n: number) => latestGo.current(viewOf(n - 1, wide)),
  }), [columnDesk, dated, film, lang, ownColumn, paper, play, today, verses, wide, words]);

  const closed = wide ? (view === 0 ? "front" : view === last ? "back" : "open") : "open";

  const [left, right] = pagesOf(view, wide);
  const parts = PARTS.filter(({ name }) => ownColumn || name !== "barColumn");
  const inPart = (i: number) => {
    const end = (parts[i + 1]?.page ?? COUNT + 1) - 1;
    return [left, right].some((p) => p !== null && p + 1 >= parts[i].page && p + 1 <= end);
  };

  return (
    <DeskContext.Provider value={desk}>
      <main className="bp-desk" lang={lang} data-lang={lang} style={{ "--dock": `${room}px` } as React.CSSProperties}>
        {film && (
          <Player list={films} id={film} docked={docked} held={Boolean(story || column || archive)} book={book}
            onPick={(next) => setFilm(next.id)} onRemove={removeFilm} onClose={closePlayer} onHeight={setDockHeight} />
        )}
        <div ref={stage} className="bp-stage" {...drag}>
          <div ref={book} className="bp-book" data-wide={wide} data-lies={closed} data-turning={turning ? "" : undefined}>
            <StudyDesk>{PAGES.map((Page, i) => {
              const shown = i === shownLeft || i === shownRight;
              return (
                <div key={i} className="bp-cut" data-side={i % 2 ? "left" : "right"} data-lies={shown ? "open" : waiting.includes(i) ? "under" : undefined}>
                  <div className="bp-uncut">
                    <section className="bp-page" data-page={i} data-side={i % 2 ? "left" : "right"} data-shown={shown ? "" : undefined}
                      aria-label={`${fill(words.pageLabel, { n: i + 1 })} ${pageName(words, i + 1, Boolean(ownColumn), paper.edition)}`} inert={!shown}>
                      <Page />
                    </section>
                  </div>
                </div>
              );
            })}</StudyDesk>
            {!wide && (
              <div className="bp-bed" aria-hidden="true">
                <div className="bp-cut bp-back">
                  <div className="bp-uncut"><div className="bp-page" data-bare="" /><i className="bp-creases" /></div>
                </div>
              </div>
            )}
            {wide && view > 0 && !turning && <button type="button" className="bp-edge" data-edge="-1" aria-label={words.prev} onKeyDown={(e) => e.key === "Enter" && go(view - 1)} />}
            {wide && view < last && !turning && <button type="button" className="bp-edge" data-edge="1" aria-label={words.next} onKeyDown={(e) => e.key === "Enter" && go(view + 1)} />}
          </div>
          {!wide && [-1, 1].map((by) => (
            <button key={by} type="button" className="bp-turn" data-by={by} disabled={by < 0 ? view === 0 : view === last}
              aria-label={by < 0 ? words.prev : words.next} onClick={() => go(view + by)}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d={by < 0 ? "M15 4 7 12l8 8" : "m9 4 8 8-8 8"} /></svg>
            </button>
          ))}
        </div>
        <p className="bp-desk-foot"><Link href="/studio/structure" prefetch={false}>{words.editor}</Link></p>

        <nav className="bp-bar" aria-label={words.contents}>
          <button type="button" className="bp-step" onClick={() => go(view - 1)} disabled={view === 0} aria-label={words.prev}>←</button>
          <ol>
            {parts.map(({ name, page: n }, i) => (
              <li key={name}>
                <button type="button" aria-current={inPart(i) ? "page" : undefined} onClick={() => go(viewOf(n - 1, wide))}>{words[name]}</button>
              </li>
            ))}
          </ol>
          <PageSlider page={(turning?.goal ?? page) + 1} count={COUNT} name={words.slider}
            label={(n) => `${fill(words.pageLabel, { n })} · ${pageName(words, n, Boolean(ownColumn), paper.edition)}`}
            onPick={(n) => go(viewOf(n - 1, wide), n - 1)} />
          <button type="button" className="bp-contents-button" aria-expanded={contents} onClick={() => setContents(!contents)}>
            {contents ? words.close : words.contents}
          </button>
          <button type="button" className="bp-step" onClick={() => go(view + 1)} disabled={view === last} aria-label={words.next}>→</button>
          <button type="button" className="bp-lang" lang={lang === "ko" ? "en" : "ko"} onClick={desk.switchLang}>
            {lang === "ko" ? "English" : "한국어"}
          </button>
        </nav>
        {contents && (
          <ol className="bp-contents">
            {PAGES.map((_, i) => (
              <li key={i}>
                <button type="button" aria-current={i === left || i === right ? "page" : undefined}
                  onClick={() => { setContents(false); go(viewOf(i, wide)); }}>
                  <b>{i + 1}</b> {pageName(words, i + 1, Boolean(ownColumn), paper.edition)}
                </button>
              </li>
            ))}
            <li className="bp-contents-admin"><Link href="/studio/structure" prefetch={false}>{words.editor}</Link></li>
          </ol>
        )}
        {!touched && <p className="bp-hint">{wide ? words.hint : words.swipe}</p>}
        {archive && <ArchiveDialog onClose={() => setArchive(false)} />}
        {column && <ColumnDialog key={column} id={column} onClose={() => setColumn(null)} />}
        {story && <StoryDialog key={story} id={story} onClose={() => setStory(null)} />}
      </main>
    </DeskContext.Provider>
  );
}

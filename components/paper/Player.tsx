"use client";

import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { useDesk } from "./Pages";
import type { Film } from "./types";
import { loadYouTube, STATE, type YouTubePlayer } from "./youtube";

type Status = "loading" | "playing" | "paused" | "stopped" | "error";

/** YouTube asks for a player of at least 200 by 200 pixels. */
const SMALLEST = 200;

/** Where the film is printed on the open page, if that place is large enough to play in. */
export function placeOf(book: HTMLElement | null, id: string) {
  const el = book?.querySelector<HTMLElement>(`.bp-page[data-shown] [data-film-place="${CSS.escape(id)}"]`);
  return el && el.offsetWidth >= SMALLEST && el.offsetHeight >= SMALLEST ? el : null;
}

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

const ICONS = {
  play: "M7 4.5v15l12-7.5z",
  pause: "M6.5 5h4v14h-4zM13.5 5h4v14h-4z",
  stop: "M6 6h12v12H6z",
  rewind: "M12 5.5v13L3 12zM21 5.5v13L12 12z",
  forward: "M3 5.5v13l9-6.5zM12 5.5v13l9-6.5z",
  close: "M6 4.6 12 10.6 18 4.6 19.4 6 13.4 12 19.4 18 18 19.4 12 13.4 6 19.4 4.6 18 10.6 12 4.6 6z",
};
const Icon = ({ name }: { name: keyof typeof ICONS }) => (
  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden><path d={ICONS[name]} fill="currentColor" /></svg>
);

/**
 * The paper's one film player. It first lies over the place where the film is printed. When
 * the page is turned it moves above the paper and plays on, with its own buttons and the list
 * of films played so far. The same player is only laid somewhere else, so the film never restarts.
 */
export default function Player({ list, id, docked, held, book, onPick, onRemove, onClose, onHeight }: {
  list: Film[]; id: string; docked: boolean;
  /** Something lies over the paper: the film waits. */
  held: boolean;
  book: RefObject<HTMLDivElement | null>;
  onPick: (film: Film) => void; onRemove: (id: string) => void; onClose: () => void; onHeight: (px: number) => void;
}) {
  const { lang, words } = useDesk();
  const box = useRef<HTMLElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const player = useRef<YouTubePlayer | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  const [time, setTime] = useState({ now: 0, all: 0 });
  const [open, setOpen] = useState(false);

  const place = list.findIndex((f) => f.id === id);
  const film = list[place];
  const events = useRef({ ended: () => {} });
  useEffect(() => {
    events.current.ended = () => {
      if (list[place + 1]) onPick(list[place + 1]);
      else setStatus("stopped");
    };
  });

  // One player for as long as the list lasts; another film is loaded into it.
  const wanted = useRef(id);
  useEffect(() => {
    let gone = false;
    const mount = document.createElement("div");
    screen.current?.append(mount);
    loadYouTube().then((YT) => {
      if (gone) return;
      const made = new YT.Player(mount, {
        host: "https://www.youtube-nocookie.com",
        width: "100%",
        height: "100%",
        videoId: wanted.current,
        playerVars: { autoplay: 1, playsinline: 1, rel: 0, origin: window.location.origin },
        events: {
          onReady: () => {
            player.current = made;
          },
          onStateChange: ({ data }) => {
            if (data === STATE.playing || data === STATE.buffering) setStatus("playing");
            if (data === STATE.paused) setStatus("paused");
            if (data === STATE.ended) events.current.ended();
          },
          onError: () => setStatus("error"),
        },
      });
    }).catch(() => !gone && setStatus("error"));
    const el = screen.current;
    return () => {
      gone = true;
      player.current?.destroy();
      player.current = null;
      el?.replaceChildren();
    };
  }, []);

  useEffect(() => {
    if (wanted.current === id) return;
    wanted.current = id;
    player.current?.loadVideoById(id);
  }, [id]);

  useEffect(() => {
    if (held) player.current?.pauseVideo();
  }, [held]);

  useEffect(() => {
    if (!docked || status !== "playing") return;
    const read = () => {
      const p = player.current;
      if (p) setTime({ now: p.getCurrentTime() || 0, all: p.getDuration() || 0 });
    };
    read();
    const timer = window.setInterval(read, 500);
    return () => window.clearInterval(timer);
  }, [docked, id, status]);

  // On the page: lie exactly over the printed film.
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    if (docked) {
      el.removeAttribute("style");
      const tell = () => onHeight(el.offsetHeight);
      tell();
      const watch = new ResizeObserver(tell);
      watch.observe(el);
      return () => {
        watch.disconnect();
        onHeight(0);
      };
    }
    const lay = () => {
      const spot = placeOf(book.current, id);
      const desk = el.parentElement;
      if (!spot || !desk) return;
      const a = spot.getBoundingClientRect();
      const b = desk.getBoundingClientRect();
      Object.assign(el.style, { left: `${a.left - b.left}px`, top: `${a.top - b.top}px`, width: `${a.width}px`, height: `${a.height}px` });
    };
    lay();
    const watch = new ResizeObserver(lay);
    if (book.current) watch.observe(book.current);
    book.current?.querySelectorAll(".bp-page[data-shown] > *").forEach((n) => watch.observe(n));
    window.addEventListener("resize", lay);
    return () => {
      watch.disconnect();
      window.removeEventListener("resize", lay);
    };
  }, [book, docked, id, lang, onHeight]);

  const seek = (to: number) => {
    const p = player.current;
    if (!p) return;
    const at = Math.max(0, Math.min(to, (p.getDuration() || to) - 0.5));
    p.seekTo(at, true);
    setTime((t) => ({ ...t, now: at }));
  };
  const nowAt = () => player.current?.getCurrentTime() || 0;

  if (!film) return null;
  return (
    <section ref={box} className="bp-player" data-docked={docked ? "" : undefined} aria-label={words.playlist}>
      <div className="bp-screen" ref={screen} />
      {docked && (
        <div className="bp-deckhand">
          <p className="bp-now"><b>{film.title[lang]}</b> <span>{film.channel}</span></p>
          {status === "error" ? (
            <p className="bp-film-error">
              {words.filmError} <a href={`https://www.youtube.com/watch?v=${id}`} target="_blank" rel="noopener noreferrer">{words.onYoutube}</a>
            </p>
          ) : (
            <p className="bp-track">
              <span>{clock(time.now)}</span>
              <input type="range" min={0} max={Math.max(1, time.all)} step={1} value={Math.min(time.now, Math.max(1, time.all))}
                aria-label={film.title[lang]} aria-valuetext={clock(time.now)} onChange={(e) => seek(Number(e.target.value))} />
              <span>{clock(time.all)}</span>
            </p>
          )}
          <p className="bp-buttons">
            <button type="button" onClick={() => seek(nowAt() - 10)} aria-label={words.rewind} title={words.rewind}><Icon name="rewind" /></button>
            {status === "playing"
              ? <button type="button" onClick={() => player.current?.pauseVideo()} aria-label={words.pause} title={words.pause}><Icon name="pause" /></button>
              : <button type="button" onClick={() => player.current?.playVideo()} aria-label={words.play} title={words.play}><Icon name="play" /></button>}
            <button type="button" aria-label={words.stop} title={words.stop} onClick={() => {
              player.current?.stopVideo();
              setStatus("stopped");
              setTime((t) => ({ ...t, now: 0 }));
            }}><Icon name="stop" /></button>
            <button type="button" onClick={() => seek(nowAt() + 10)} aria-label={words.forward} title={words.forward}><Icon name="forward" /></button>
            <button type="button" className="bp-list-button" aria-expanded={open} onClick={() => setOpen(!open)}>{words.playlist} {list.length}</button>
            <button type="button" className="bp-player-close" onClick={onClose} aria-label={words.closePlayer} title={words.closePlayer}><Icon name="close" /></button>
          </p>
        </div>
      )}
      {docked && (
        <div className="bp-playlist" data-open={open ? "" : undefined}>
          <h2>{words.playlist}</h2>
          <ol>
            {list.map((f) => (
              <li key={f.id} aria-current={f.id === id ? "true" : undefined}>
                <button type="button" onClick={() => (f.id === id ? player.current?.playVideo() : onPick(f))}>{f.title[lang]}</button>
                <button type="button" onClick={() => onRemove(f.id)} aria-label={`${words.remove}: ${f.title[lang]}`} title={words.remove}>×</button>
              </li>
            ))}
          </ol>
          <p>{words.filmNote} <a href="https://www.youtube.com/t/terms" target="_blank" rel="noopener noreferrer">{words.filmTerms}</a></p>
        </div>
      )}
    </section>
  );
}

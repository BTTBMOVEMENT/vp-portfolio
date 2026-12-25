/**
 * One sheet of the paper, folded over where the reader pulls it.
 *
 * Paper bends but does not stretch, so a sheet can only roll along a straight line. Pull a
 * corner towards you and that line lies halfway between where the corner was and where it is
 * now, square to the pull: the part that has come over is a triangle, which widens into a
 * four-sided flap once the line reaches the far corner. That is what is worked out here.
 *
 * Coordinates: x runs from the spine (0) to the outer edge (width), y from the top of the part
 * of the sheet that is on screen. `mirror` turns the picture round for a left-hand page.
 */
export type Point = { x: number; y: number };

export type Sheet = {
  width: number;
  height: number;
  /** The corner that is being brought over. */
  corner: Point;
  radius: number;
};

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** How far a point moves when it lies `depth` beyond the line where the paper starts to roll. */
const shift = (depth: number, r: number) => {
  if (depth <= 0) return 0;
  return depth < Math.PI * r ? depth - r * Math.sin(depth / r) : 2 * depth - Math.PI * r;
};

/** The depth at which a point has moved by `distance`. */
function depthFor(distance: number, r: number) {
  if (distance >= Math.PI * r) return (distance + Math.PI * r) / 2;
  let a = 0;
  let b = Math.PI * r;
  for (let i = 0; i < 24; i++) {
    const mid = (a + b) / 2;
    if (shift(mid, r) < distance) a = mid;
    else b = mid;
  }
  return b;
}

/** Keeps the corner where the paper can reach: the sheet stays bound at the spine. */
export function reachable(sheet: Sheet, p: Point): Point {
  const { width: w, height: h, corner } = sheet;
  let { x, y } = p;
  for (const [cy, reach] of [[corner.y, w], [corner.y ? 0 : h, Math.hypot(w, h)]]) {
    const far = Math.hypot(x, y - cy);
    if (far > reach) {
      x = (x / far) * reach;
      y = cy + ((y - cy) / far) * reach;
    }
  }
  return { x, y };
}

/**
 * Where the corner has to be so that the paper the reader took hold of at `from` is now under
 * the hand at `to`. The fold opens from the nearest corner towards the hand.
 */
export function cornerFor(sheet: Sheet, from: Point, to: Point): Point {
  const { width: w, corner, radius: r } = sheet;
  const down = corner.y ? 1 : -1;
  const held = Math.max(from.x, w * 0.45);
  const travel = Math.max(0, from.x - to.x);
  const fx = held - travel;
  if (travel < 0.5) return corner;

  const leg = Math.max(1, Math.abs(corner.y - to.y));
  const lean = Math.min(0.9, (70 + 1.1 * travel) / leg) * (1 - clamp(travel / (2 * held), 0, 1)) ** 1.1;
  // the point of the sheet that ends up under the hand
  const my = down > 0 ? Math.min(corner.y, to.y + lean * travel) : Math.max(corner.y, to.y - lean * travel);
  const dx = held - fx;
  const dy = my - to.y;
  const s = Math.hypot(dx, dy) || 1;
  const n = { x: dx / s, y: dy / s };
  const depth = depthFor(s, r) + (w - held) * n.x + (corner.y - my) * n.y;
  const move = shift(depth, r);
  // the first moments: the corner lifts and catches up with the hand
  const t = clamp(travel / (50 + 0.7 * (w - held)), 0, 1);
  const k = t * t * (3 - 2 * t);
  return { x: corner.x - n.x * move * k, y: corner.y - n.y * move * k };
}

export type Fold = {
  /** Puts the corner of the sheet at this place. */
  set: (p: Point) => void;
  remove: () => void;
};

/**
 * A page in the two wrappers that fold it. While it turns, `cut` is a window laid along the line
 * where the paper rolls, and `uncut` turns the page back upright inside it. The browser moves both
 * without drawing the page again, so the print, the grain and the creases stay on the paper.
 */
type Piece = { cut: HTMLElement; uncut: HTMLElement; page: HTMLElement };

export function pieceOf(page: HTMLElement | null): Piece | null {
  const uncut = page?.parentElement;
  const cut = uncut?.parentElement;
  return page && uncut && cut ? { cut, uncut, page } : null;
}

const element = (className: string, css = "") => {
  const el = document.createElement("i");
  el.className = className;
  el.setAttribute("aria-hidden", "true");
  el.style.cssText = css;
  return el;
};

export function createFold(opts: {
  book: HTMLElement;
  /** The page facing the reader, and the one printed on its back (bare paper when one page is shown at a time). */
  up: Piece;
  down: Piece;
  spine: number;
  /** The part of the page that is on screen. */
  top: number;
  sheet: Sheet;
  mirror: boolean;
  /** Where on the sheet the hand is, for the creases it leaves. */
  held: Point;
}): Fold {
  const { book, up, down, spine, top, sheet, mirror, held } = opts;
  const { width: w, height: h, corner, radius } = sheet;
  const side = mirror ? -1 : 1;
  /** Longer than any line across the sheet. */
  const FAR = Math.ceil(Math.hypot(w, h)) + 60;

  // the shadow on the page underneath
  const ground = element("bp-ground", `left:${spine + (mirror ? -w : 0)}px;top:${top}px;width:${w}px;height:${h}px`);
  const cast = element("bp-cast", `height:${FAR * 2}px`);
  ground.append(cast);
  book.append(ground);

  // Lying in the paper, every page is as tall as the tallest. Lifted out of it, it has to keep that height,
  // or its print would move up and the page beneath would look out under its foot.
  const tall = [up, down].map(({ page }) => page.offsetHeight);
  for (const [i, piece, z] of [[0, up, 4], [1, down, 5]] as const) {
    piece.cut.dataset.turned = "";
    piece.cut.style.cssText = `left:${spine}px;top:${top}px;width:${FAR}px;height:${FAR * 2}px;z-index:${z}`;
    piece.uncut.style.cssText = `width:${w}px;height:${h}px`;
    if ("bare" in piece.page.dataset) continue;
    piece.page.style.height = `${tall[i]}px`;
    if (top) piece.page.style.transform = `translateY(${-top}px)`;
  }
  // the shading lies on the paper only, so it is cut off with it
  const bend = element("bp-bend", `width:${radius * 2.2}px;height:${FAR * 2}px`);
  up.uncut.append(bend);
  const roll = element("bp-roll", `width:${radius * 7}px;height:${FAR * 2}px`);
  down.uncut.append(roll);
  const kept = down.uncut.querySelector<HTMLElement>(".bp-creases");
  const creases = kept ?? element("bp-creases");
  // the back page is printed the other way round, so its left is the sheet's outer edge
  creases.style.transform = `translate(${mirror ? held.x : w - held.x}px, ${held.y}px)`;
  if (!kept) down.uncut.append(creases);

  const matrix = (el: HTMLElement, a: number, b: number, c: number, d: number, e: number, f: number) => {
    el.style.transform = `matrix(${a.toFixed(5)},${b.toFixed(5)},${c.toFixed(5)},${d.toFixed(5)},${e.toFixed(2)},${f.toFixed(2)})`;
  };

  return {
    set(p) {
      const vx = corner.x - p.x;
      const vy = corner.y - p.y;
      const s = Math.hypot(vx, vy);
      const nx = s > 0.5 ? vx / s : 1;
      const ny = s > 0.5 ? vy / s : 0;
      // the roll tightens as the fold comes up to the spine
      const room = Math.min(2 * w * nx - s, 2 * (w * nx + (corner.y ? h : -h) * ny) - s) / Math.PI;
      const r = clamp(room, 0.6, radius);
      const depth = s > 0.5 ? depthFor(s, r) : 0;
      const qx = corner.x - nx * depth;
      const qy = corner.y - ny * depth;

      /**
       * Lays one piece. `n0` is the depth on the sheet where its window begins, `m0` where that lies
       * on the desk, measured from the line of the roll; the back runs the other way (`k` = -1).
       */
      const lay = ({ cut, uncut }: Piece, back: boolean, n0: number, m0: number, shade: HTMLElement, sx: number, at: number) => {
        const k = back ? -1 : 1;
        matrix(cut, side * nx * k, ny * k, side * -ny, nx, side * (qx + nx * m0 + ny * FAR), qy + ny * m0 - nx * FAR);
        // printed page → window (a page printed on the other side runs the other way)
        const flip = back !== mirror;
        const gx = flip ? -1 : 1;
        const x0 = flip ? w : 0;
        const ex = (x0 - qx) * nx - qy * ny - n0;
        const ey = (x0 - qx) * -ny - qy * nx + FAR;
        matrix(uncut, gx * nx, gx * -ny, ny, nx, ex, ey);
        // and back again, so that the shading follows the roll
        const a = gx * nx;
        const b = ny;
        matrix(shade, a * sx, b * sx, gx * -ny, nx, a * at - gx * (nx * ex - ny * ey), b * at - (ny * ex + nx * ey));
      };
      // the page lies flat as far as the outline of the roll, and its back begins there
      lay(up, false, r - FAR, r - FAR, bend, 1, FAR - radius * 2.2);
      lay(down, true, Math.PI * r - r, r, roll, r / radius, 0);
      bend.style.opacity = String(clamp(s / 60, 0, 1));

      const outline = Math.min(depth, r);
      const px = qx + nx * outline + ny * FAR;
      const py = qy + ny * outline - nx * FAR;
      matrix(cast, side * nx, ny, side * -ny, nx, side * px + (mirror ? w : 0), py);
      cast.style.opacity = String(clamp(s / 90, 0, 1));
      // the paper is smooth again once it lies down
      creases.style.opacity = String(clamp(room / radius, 0, 1));
    },
    remove() {
      for (const { cut, uncut, page } of [up, down]) {
        delete cut.dataset.turned;
        cut.removeAttribute("style");
        uncut.removeAttribute("style");
        page.style.removeProperty("transform");
        page.style.removeProperty("height");
      }
      ground.remove();
      bend.remove();
      roll.remove();
      if (!kept) creases.remove();
    },
  };
}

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

type Strip = { outer: HTMLElement; inner: HTMLElement; shade: HTMLElement; back: boolean };

function copyPage(page: HTMLElement | null, width: number, top: number) {
  const copy = page ? (page.cloneNode(true) as HTMLElement) : document.createElement("div");
  if (!page) copy.className = "bp-page bp-bare";
  copy.removeAttribute("data-shown");
  copy.classList.add("bp-copy");
  copy.querySelectorAll("iframe").forEach((n) => n.remove());
  copy.style.cssText = `width:${width}px;height:${page ? `${page.offsetHeight}px` : "100%"};top:${page ? -top : 0}px`;
  return copy;
}

export function createFold(opts: {
  book: HTMLElement;
  /** The page facing the reader, and the one printed on its back. Without a back page the paper is bare. */
  up: HTMLElement;
  down: HTMLElement | null;
  spine: number;
  /** The part of the page that is on screen. */
  top: number;
  sheet: Sheet;
  mirror: boolean;
  slices: number;
  /** Where on the sheet the hand is, for the creases it leaves. */
  held: Point;
}): Fold {
  const { book, up, down, spine, top, sheet, mirror, slices, held } = opts;
  const { width: w, height: h, corner, radius } = sheet;
  const side = mirror ? -1 : 1;
  /** Longer than any line across the sheet. */
  const FAR = Math.ceil(Math.hypot(w, h)) + 60;

  const leaf = document.createElement("div");
  leaf.className = "bp-leaf";
  leaf.setAttribute("aria-hidden", "true");
  leaf.inert = true;
  leaf.style.cssText = `left:${spine}px;top:${top}px`;

  const ground = document.createElement("div");
  ground.className = "bp-ground";
  ground.style.cssText = `left:${mirror ? -w : 0}px;width:${w}px;height:${h}px`;
  const cast = document.createElement("i");
  ground.append(cast);
  leaf.append(ground);

  const strips: Strip[] = [];
  const add = (back: boolean) => {
    const outer = document.createElement("div");
    outer.className = "bp-strip";
    outer.style.height = `${FAR * 2}px`;
    const inner = document.createElement("div");
    inner.className = "bp-inner";
    inner.style.cssText = `width:${w}px;height:${h}px`;
    const page = document.createElement("div");
    page.className = "bp-window";
    page.append(copyPage(back ? down : up, w, top));
    inner.append(page);
    // the shading lies on the paper only, so it is cut off with it
    const shade = document.createElement("i");
    shade.style.height = `${FAR * 2}px`;
    page.append(shade);
    outer.append(inner);
    leaf.append(outer);
    strips.push({ outer, inner, shade, back });
    return page;
  };
  add(false);
  for (let i = 0; i < slices * 2; i++) add(i >= slices);
  const flap = add(true);
  const creases = document.createElement("b");
  creases.className = "bp-creases";
  // the back page is printed the other way round, so its left is the sheet's outer edge
  creases.style.left = `${mirror ? held.x : w - held.x}px`;
  creases.style.top = `${held.y}px`;
  flap.append(creases);
  book.append(leaf);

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

      const quarter = (Math.PI * r) / 2;
      strips.forEach(({ outer, inner, shade, back }, i) => {
        const lastOne = i === strips.length - 1;
        const n0 = i === 0 ? -FAR : lastOne ? Math.PI * r : ((i - 1) * quarter) / slices;
        const n1 = i === 0 ? 0 : lastOne ? Math.PI * r + FAR : (i * quarter) / slices;
        const at = (n: number) => (n <= 0 ? n : n < Math.PI * r ? r * Math.sin(n / r) : Math.PI * r - n);
        const m0 = at(n0);
        const k = (at(n1) - m0) / (n1 - n0);
        // half a pixel of overlap hides the joins
        const lap = i === 0 || lastOne ? 0 : 0.6;
        outer.style.width = `${n1 - n0 + lap}px`;

        // strip → desk
        const ox = qx + nx * m0 + ny * FAR;
        const oy = qy + ny * m0 - nx * FAR;
        matrix(outer, side * nx * k, ny * k, side * -ny, nx, side * ox, oy);

        // printed page → strip (a page printed on the other side runs the other way)
        const flip = back !== mirror;
        const gx = flip ? -1 : 1;
        const x0 = flip ? w : 0;
        const ex = (x0 - qx) * nx - qy * ny - n0;
        const ey = (x0 - qx) * -ny - qy * nx + FAR;
        matrix(inner, gx * nx, gx * -ny, ny, nx, ex, ey);
        // and back again, so that the shading follows the roll
        shade.style.width = `${n1 - n0 + lap}px`;
        matrix(shade, gx * nx, ny, gx * -ny, nx, -gx * (nx * ex - ny * ey), -(ny * ex + nx * ey));

        if (i === 0) {
          shade.style.background = `linear-gradient(to left, rgb(28 16 5 / ${(0.2 * clamp(s / 60, 0, 1)).toFixed(3)}), transparent ${Math.round(r * 2.2)}px)`;
        } else if (lastOne) {
          shade.style.background = `linear-gradient(to right, rgb(28 16 5 / 0.2), rgb(255 246 222 / 0.16) ${Math.round(r * 1.1)}px, transparent ${Math.round(r * 5)}px)`;
        } else {
          const dark = (n: number) => {
            const a = n / r;
            return back ? 0.42 - 0.22 * Math.sin(a - Math.PI / 2) : 0.2 + 0.34 * (1 - Math.cos(a));
          };
          shade.style.background = `linear-gradient(to right, rgb(28 16 5 / ${dark(n0).toFixed(3)}), rgb(28 16 5 / ${dark(n1).toFixed(3)}))`;
        }
      });

      // the shadow the roll throws on the page underneath
      const outline = depth < quarter ? r * Math.sin(depth / r) : r;
      const sx = qx + nx * outline + ny * FAR;
      const sy = qy + ny * outline - nx * FAR;
      matrix(cast, side * nx, ny, side * -ny, nx, side * sx + (mirror ? w : 0), sy);
      cast.style.opacity = String(clamp(s / 90, 0, 1));
      creases.style.opacity = String(clamp((s - 40) / 160, 0, 1) * clamp(room / radius, 0, 1));
    },
    remove() {
      leaf.remove();
    },
  };
}

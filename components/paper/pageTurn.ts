/**
 * Turns one sheet of the paper as a bending surface.
 *
 * The sheet is cut into narrow vertical strips. Each strip hangs on the one before it, and
 * the strips nearest the reader's hand turn first, so the paper curls instead of swinging
 * like a door. Every strip shows its slice of a copy of the real page; moving photographs
 * are copied as the frame that was on screen.
 */
export type Leaf = {
  /** 0: lying on the right · 1: lying on the left */
  set: (p: number) => void;
  remove: () => void;
};

const LAG = 0.55;
const smooth = (t: number) => {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
};

function copyPage(page: HTMLElement) {
  const copy = page.cloneNode(true) as HTMLElement;
  copy.removeAttribute("data-shown");
  copy.classList.add("bp-copy");
  const films = page.querySelectorAll("video");
  copy.querySelectorAll("video").forEach((node, i) => {
    const film = films[i];
    if (film.readyState < 2) {
      const img = document.createElement("img");
      img.src = film.poster;
      img.alt = "";
      node.replaceWith(img);
      return;
    }
    const still = document.createElement("canvas");
    still.width = Math.min(film.videoWidth, 800);
    still.height = Math.round((still.width * film.videoHeight) / film.videoWidth);
    still.getContext("2d")?.drawImage(film, 0, 0, still.width, still.height);
    node.replaceWith(still);
  });
  return copy;
}

export function createLeaf(opts: {
  book: HTMLElement;
  front: HTMLElement;
  /** The page on the other side of the sheet. Without one the back is bare newsprint. */
  back: HTMLElement | null;
  left: number;
  width: number;
  height: number;
  strips: number;
  forward: boolean;
}): Leaf {
  const { book, front, back, left, width, height, strips, forward } = opts;
  const w = width / strips;

  const leaf = document.createElement("div");
  leaf.className = "bp-leaf";
  leaf.setAttribute("aria-hidden", "true");
  leaf.inert = true;
  leaf.style.cssText = `left:${left}px;width:${width}px;height:${height}px`;

  const joints: HTMLElement[] = [];
  const shades: [HTMLElement, HTMLElement][] = [];
  // canvases lose their picture in cloneNode, so every strip copies the live page itself
  let parent: HTMLElement = leaf;

  for (let i = 0; i < strips; i++) {
    const joint = document.createElement("div");
    joint.className = "bp-joint";
    joint.style.cssText = `left:${i ? w : 0}px;width:${w}px`;

    const pair: HTMLElement[] = [];
    for (const side of ["front", "back"] as const) {
      const face = document.createElement("div");
      face.className = `bp-face bp-face-${side}`;
      const source = side === "front" ? front : back;
      const slice = side === "front" ? i : strips - 1 - i;
      const sheet = source ? copyPage(source) : document.createElement("div");
      if (!source) sheet.className = "bp-page bp-copy bp-bare";
      sheet.style.cssText = `width:${width}px;height:${height}px;transform:translateX(${-slice * w}px)`;
      const shade = document.createElement("i");
      face.append(sheet, shade);
      joint.append(face);
      pair.push(shade);
    }
    shades.push([pair[0], pair[1]]);
    joints.push(joint);
    parent.append(joint);
    parent = joint;
  }
  book.append(leaf);

  return {
    set(p) {
      let before = 0;
      for (let i = 0; i < strips; i++) {
        const u = strips > 1 ? i / (strips - 1) : 1;
        const angle = 180 * smooth(p * (1 + LAG) - LAG * (forward ? 1 - u : u));
        joints[i].style.transform = `rotateY(${before - angle}deg)`;
        before = angle;
        const lift = Math.sin((angle * Math.PI) / 180);
        // the light comes from the upper left: the front darkens as it lifts, the back stays lighter
        shades[i][0].style.opacity = String(0.62 * lift);
        shades[i][1].style.opacity = String(0.34 * lift);
      }
      const arch = Math.sin(Math.PI * Math.min(1, Math.max(0, p)));
      book.style.setProperty("--lift", arch.toFixed(3));
      book.style.setProperty("--turn", p.toFixed(3));
    },
    remove() {
      leaf.remove();
      book.style.removeProperty("--lift");
      book.style.removeProperty("--turn");
    },
  };
}

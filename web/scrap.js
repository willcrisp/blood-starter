// Scrap: the pieces out in space, and the level of the ship that they make, at the top of the screen. The rules are in `live/scrap.blood`.

import { glows } from "./fire.js";
import { el } from "./kit.js";
import { isStill, load } from "./paint.js";

/** Small, medium and large, from which worth on, how many pixels are a unit, and the pixel in their middle. */
const PIECES = [
  { from: 0, picture: load("scrap-1.webp"), scale: 38.2, origin: [63.4, 43.6] },
  { from: 4, picture: load("scrap-2.webp"), scale: 28.97, origin: [63.3, 58.5] },
  { from: 12, picture: load("scrap-3.webp"), scale: 21.72, origin: [58.7, 66] },
];
/** For how many seconds one fades before it is gone, and from which worth on it is on the map. */
const FADES = 12, MAPPED = 3;

/** The numbers of the scrap, in the order of `put_scrap` in Blood. `part` is how full the bar to the next level is, and `at` where a piece is in space. */
export const readScrap = (next) => ({
  scrap: next(), level: next(), part: next(),
  scraps: Array.from({ length: next() }, () => ({ id: next(), x: next(), y: next(), vx: next(), vy: next(), worth: next(), left: next(), at: { x: next(), y: next() } })),
});

/** Small dots for the map. */
export const scrapMarks = ({ scraps }) => scraps.filter(({ worth }) => worth >= MAPPED).map(({ at, worth }) => ({ ...at, name: "", color: "#ff8a3a", size: Math.min(4.5, 1.6 + worth / 12), isUrgent: false }));

/** `top` is what is at the top of the screen, and `onlevel` is called when the ship gets better. */
export function scrap(view, main, { onlevel }) {
  const { c } = view, number = el("b", {}, "1"), bar = el("i", {}), box = el("div", { class: "level", role: "img" }, number, el("span", {}, bar));
  main.querySelector(".top .health").after(box);
  let was = null;
  return {
    /** The level, which counts from 1 for people. Call it for every frame. */
    update({ level, part, scrap }) {
      if (was?.scrap === scrap) return;
      const isUp = was && level > was.level;
      bar.style.width = `${part * 100}%`;
      number.textContent = String(level + 1);
      box.ariaLabel = `The ship is at level ${level + 1}`;
      if (isUp) {
        box.classList.remove("up");
        void box.offsetWidth;
        box.classList.add("up");
        onlevel();
      }
      was = { level, scrap };
    },
    /** All pieces, on our deck. */
    draw({ scraps }, now) {
      const still = isStill(), larger = view.scale < 4 ? 1.35 : 1;
      for (const { id, x, y, worth, left } of scraps) {
        const [px, py] = view.onScreen(x, y);
        if (px < -40 || py < -40 || px > view.width + 40 || py > view.height + 40) continue;
        const { picture, scale, origin } = PIECES.findLast(({ from }) => worth >= from), size = larger * Math.min(1.7, 1.1 + worth / 80), fades = Math.min(1, left / FADES);
        if (!picture.naturalWidth) continue;
        c.save();
        c.translate(x, y);
        c.scale(size, size);
        const beat = still ? 0 : 0.12 * Math.sin(now / 420 + id * 1.7), shine = 3.4 + Math.min(4, worth / 8);
        c.globalAlpha = (0.55 + beat) * fades;
        c.drawImage(glows.yellow, -shine, -shine, shine * 2, shine * 2);
        c.globalAlpha = 0.35 + 0.65 * fades;
        c.rotate(id * 2.4 + (still ? 0 : (now / 1000) * (id % 2 ? 0.35 : -0.35)));
        c.drawImage(picture, -origin[0] / scale, -origin[1] / scale, picture.naturalWidth / scale, picture.naturalHeight / scale);
        c.restore();
      }
      c.globalAlpha = 1;
    },
  };
}

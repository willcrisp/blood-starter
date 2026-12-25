// What goes on after a hit: fire, tar, shocks and cracks, on small ones and large ones. The rules are in `live/woe.blood`.

import { cracks, glows } from "./fire.js";

/** Its numbers, in the order of `put_woe` in Blood. `fires` is how many flames burn on it. */
export const readWoe = (next) => {
  const bits = next();
  return { isShocked: (bits & 1) > 0, isCracked: (bits & 2) > 0, isStunned: (bits & 4) > 0, isSlow: (bits & 8) > 0, fires: next() };
};

/** `jag` is the one from `brush`. */
export function woes(c, { jag }) {
  function put(picture, x, y, reach, strong) {
    c.globalAlpha = Math.min(1, strong);
    c.drawImage(picture, x - reach, y - reach, reach * 2, reach * 2);
  }

  /** On someone who is so large, in units of the deck. `own` is another number for each, so that they don't flicker together. */
  return function draw({ isShocked, isCracked, isStunned, isSlow, fires }, x, y, reach, own, now) {
    if (!isShocked && !isCracked && !isSlow && !fires) return;
    c.save();
    // Tar is dark, and drops off behind.
    if (isSlow) for (let i = 0; i < 3; i++) put(glows.smoke, x + Math.cos(own + i * 2.1) * reach * 0.6, y + Math.sin(own + i * 2.1) * reach * 0.6, reach * 1.2, 0.5);
    c.globalCompositeOperation = "lighter";
    if (isCracked) {
      const strong = 0.75 + 0.25 * Math.sin(now / 130 + own);
      put(glows.ember, x, y, reach * 1.3, 0.35 * strong);
      put(cracks, x, y, reach * 1.05, strong);
      put(cracks, x, y, reach * 0.7, strong);
    }
    if (fires) {
      // The more flames, the hotter. Large ones burn in many places.
      const hot = Math.min(1, 0.45 + fires * 0.07), count = Math.min(9, Math.round(2 + reach * 0.35)), size = Math.min(reach, 3.2 + reach * 0.12);
      for (let i = 0; i < count; i++) {
        const way = own + i * 2.4, far = i ? reach * 0.75 * Math.sqrt(i / count) : 0, part = (now / (430 + i * 37) + i * 0.37 + own) % 1, flicker = 0.75 + 0.25 * Math.sin(now / 33 + i * 5 + own);
        const px = x + Math.cos(way) * far, py = y + Math.sin(way) * far;
        put(glows.ember, px, py, size * 1.25, 0.55 * hot * flicker);
        put(glows.yellow, px + part * 0.2 * size, py - part * size * 0.9, size * 0.75 * (1 - part * 0.5), hot * (1 - part));
        if (fires > 4) put(glows.white, px, py, size * 0.35, 0.7 * flicker);
      }
    }
    if (isShocked) {
      put(glows.pale, x, y, reach * 1.3, isStunned ? 0.4 : 0.22);
      c.strokeStyle = "#dff3ff";
      c.lineWidth = Math.max(0.16, reach * 0.03);
      // Another place every few frames, or it would only be noise
      const step = Math.floor(now / 70), count = isStunned ? 3 : 1;
      for (let i = 0; i < count; i++) {
        const way = own + ((step + i * 7) * 2.4) % 6.3;
        c.globalAlpha = 0.9;
        jag(x + Math.cos(way) * reach, y + Math.sin(way) * reach, x + Math.cos(way + 1.7) * reach * 0.8, y + Math.sin(way + 1.7) * reach * 0.8, reach * 0.18);
      }
    }
    c.restore();
  };
}

// The small ones. What they do is in `live/swarm.blood`.
//
// A new kind is one more line in `BREEDS`, in the order of `Breed` in live/swarm.blood.

import { glows } from "./fire.js";
import { load, turn } from "./paint.js";
import { readWoe, woes } from "./woe.js";

/** From straight above, with the front to the right: `art/npcs` makes them. So many pixels for a unit as large as they are here, the pixel that they turn around, and where their eyes are. `fed` lies over it while one digests.
 * They are as large as `SMALL_REACH` in live/swarm.blood, with their legs a bit further out. */
const BREEDS = [{ picture: load("foe-tick.webp"), fed: load("foe-tick-fed.webp"), scale: 64, origin: [195.1, 214], eyes: [1.6, 0] }];

/** The numbers of the small ones, in the order of `put_swarm` in Blood. `hull` is how much of it is left, up to 1. */
export const readSwarm = (next) => Array.from({ length: next() }, () => ({ id: next(), breed: next(), x: next(), y: next(), vx: next(), vy: next(), hull: next(), isDigesting: next() === 1, woe: readWoe(next) }));

/** `view` is what `hold.js` says about the screen. */
export function swarm(view, paint) {
  const { c } = view, drawWoe = woes(c, paint);
  /** For each of them, which way it looks. */
  const looks = new Map();
  let last = 0;
  /** A soft light, which is a picture, because there can be many of them. */
  const glow = (picture, x, y, reach, strong) => {
    c.globalAlpha = strong;
    c.drawImage(picture, x - reach, y - reach, reach * 2, reach * 2);
  };

  return {
    /** All of them, on our deck. */
    draw({ swarm }, now) {
      const part = 1 - Math.exp(-9 * Math.min(0.1, (now - last) / 1000)), far = view.scale < 4 ? 1.35 : 1;
      last = now;
      const here = new Set(swarm.map(({ id }) => id));
      for (const id of looks.keys()) if (!here.has(id)) looks.delete(id);
      for (const { id, breed, x, y, vx, vy, isDigesting, woe } of swarm) {
        // They look where they fly.
        const to = Math.atan2(vy, vx), look = looks.has(id) ? turn(looks.get(id), to, part) : to, { picture, fed, scale, origin, eyes } = BREEDS[breed];
        looks.set(id, look);
        const [px, py] = view.onScreen(x, y);
        if (px < -40 || py < -40 || px > view.width + 40 || py > view.height + 40) continue;
        c.save();
        c.translate(x, y);
        c.rotate(look);
        // On a small screen, a bit larger than they are, or one would hardly see them
        c.scale(far, far);
        // Their eyes, so that one sees them in the dark, or what they have drunk
        if (!isDigesting) glow(glows.pale, ...eyes, 3.6, 0.48);
        c.globalAlpha = 1;
        c.imageSmoothingQuality = "high";
        for (const one of isDigesting ? [picture, fed] : [picture]) if (one.naturalWidth) c.drawImage(one, -origin[0] / scale, -origin[1] / scale, one.naturalWidth / scale, one.naturalHeight / scale);
        if (isDigesting) glow(glows.yellow, -0.5, 0, 3.4, 0.5);
        c.restore();
        drawWoe(woe, x, y, 2.6 * far, id, now);
      }
      c.globalAlpha = 1;
    },
  };
}

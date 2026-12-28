// Floating numbers for what our attacks do to enemies. What happened is in `live/hits.blood`,
// and `put_hits` sends where each hit is on our deck now, so it moves with the camera and the ship.
//
// Burn ticks and rapid small hits on the same enemy add up into one number for a moment, and stronger
// hits are brighter and a little larger, as the look's light is whiter the hotter it is.

import { isStill } from "./paint.js";

/** How long a number floats, in seconds: `HIT_LASTS` in live/hits.blood is 16 moments. */
const LASTS = 0.8;
/** At most so many on screen at once. */
const MOST = 32;
/** Small hits on one enemy within `MERGES` of the last, and `MERGED_FOR` of the first, add up to one number. */
const MERGES = 650, MERGED_FOR = 1200, SMALL = 300;
/** How large and bright it is: bone, warm, and white-hot. */
const tierOf = (amount) => (amount >= 700 ? 2 : amount >= 180 ? 1 : 0);
const FILL = ["#eadccb", "#ffe2b8", "#fff7ed"], SIZE = [13, 15, 18];
const smooth = (from, to, x) => {
  const t = Math.max(0, Math.min(1, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/** The numbers of the hits, in the order of `put_hits` in live/hits.blood. */
export const readHits = (next) => Array.from({ length: next() }, () => ({ id: next(), target: next(), isBoss: next() === 1, x: next(), y: next(), vx: next(), vy: next(), amount: next(), age: next() }));

/** `view` is what `hold.js` says about the screen. */
export function damageNumbers(view) {
  const { c } = view;
  let numbers = [], seen = new Map(), recent = new Map(), lastSeconds = -1;

  function place(hit, now) {
    const key = (hit.isBoss ? "b" : "s") + hit.target, born = now - Math.max(0, Math.min(hit.age, LASTS)) * 1000;
    if (now - born >= LASTS * 1000) return;
    if (hit.amount <= SMALL) {
      const old = recent.get(key);
      if (old && numbers.includes(old) && now - old.updated <= MERGES && now - old.startedAt <= MERGED_FOR) {
        old.amount += hit.amount;
        old.x = hit.x;
        old.y = hit.y;
        old.born = born;
        old.updated = now;
        return old;
      }
    }
    const one = { id: hit.id, key, x: hit.x, y: hit.y, amount: hit.amount, startedAt: born, born, updated: now, small: hit.amount <= SMALL, wobble: (((hit.id * 37) % 11) - 5) / 5 };
    numbers.push(one);
    if (one.small) recent.set(key, one);
    while (numbers.length > MOST) {
      // Drop whichever has been here the longest.
      let oldest = 0;
      for (let i = 1; i < numbers.length; i++) if (numbers[i].born < numbers[oldest].born) oldest = i;
      const [gone] = numbers.splice(oldest, 1);
      if (recent.get(gone.key) === gone) recent.delete(gone.key);
    }
    return one;
  }

  return {
    /** All of them, over what is on the deck. */
    draw(space, now) {
      const { hits, seconds } = space;
      if (seconds < lastSeconds) {
        numbers = [];
        seen.clear();
        recent.clear();
      }
      lastSeconds = seconds;
      const present = new Set();
      for (const hit of hits ?? []) {
        present.add(hit.id);
        const known = seen.get(hit.id);
        if (known) {
          known.at = now;
          continue;
        }
        seen.set(hit.id, { at: now, one: place(hit, now) });
      }
      // Remember only what is still near, so an id from a replay is not shown twice and the list stays small.
      for (const [id, known] of seen) if (!present.has(id) && now - known.at > 1500) seen.delete(id);
      numbers = numbers.filter((one) => now - one.born < LASTS * 1000);
      for (const [key, one] of recent) if (!numbers.includes(one)) recent.delete(key);
      if (!numbers.length) return;

      const still = isStill();
      c.save();
      c.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.lineJoin = "round";
      for (const one of numbers) {
        const age = (now - one.born) / 1000;
        if (age < 0 || age >= LASTS) continue;
        const t = age / LASTS, [px, py] = view.onScreen(one.x, one.y);
        if (px < -60 || py < -60 || px > view.width + 60 || py > view.height + 60) continue;
        const tier = tierOf(one.amount), rise = still ? 0 : -22 * (1 - (1 - t) ** 2), drift = still ? 0 : one.wobble * 6 * t;
        const pop = still ? 1 : 1 + 0.12 * Math.max(0, 1 - t * 5);
        const x = Math.round(px + drift), y = Math.round(py - 8 + rise), text = String(one.amount);
        c.globalAlpha = 1 - smooth(0.58, 1, t);
        c.font = `600 ${Math.round(SIZE[tier] * pop * 10) / 10}px "IBM Plex Mono", monospace`;
        c.lineWidth = tier === 2 ? 3.6 : 3;
        c.strokeStyle = "#090909d8";
        c.strokeText(text, x, y);
        c.fillStyle = FILL[tier];
        c.fillText(text, x, y);
      }
      c.restore();
    },
  };
}

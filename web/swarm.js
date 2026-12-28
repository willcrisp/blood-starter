// The small ones. What they do is in `live/swarm.blood`.
//
// A new kind is one more line in `BREEDS`, in the order of `Breed` in live/swarm.blood.

import { dice, glows } from "./fire.js";
import { isStill, load, turn } from "./paint.js";
import { DEEP, WIDE } from "./ship.js";
import { readWoe, woes } from "./woe.js";

/** From straight above, with the front to the right: `art/npcs` makes them. So many pixels for a unit as large as they are here, the pixel that they turn around, and what glows: which light, where, how far and how strong. `fed` lies over a tick while it digests or drinks from our hull.
 * `edge` is how far one reaches, `reach` in `traits_of` in live/swarm.blood, with their legs a bit further out, and `blast` how large it blows up. One that `spins` turns all the time, and does not look where it flies. */
const BREEDS = [
  { picture: load("foe-tick.webp"), fed: load("foe-tick-fed.webp"), scale: 64, origin: [195.1, 214], lights: [["pale", 1.6, 0, 3.6, 0.48]], edge: 2.8, blast: 3.4 },
  { picture: load("foe-mine.webp"), scale: 60, origin: [210, 210], lights: [["pale", 0, 0, 2.2, 0.5]], edge: 3.4, blast: 8, spins: 0.4 },
  { picture: load("foe-skiff.webp"), scale: 27.009, origin: [195.7, 206.4], lights: [["yellow", -5, 0.2, 4.5, 0.6]], edge: 5, blast: 5.5 },
  { picture: load("foe-shieldback.webp"), scale: 28.788, origin: [204, 240], lights: [["pale", -0.7, 0, 3, 0.5], ["yellow", -5.2, 0, 4.5, 0.6]], edge: 6, blast: 7 },
  { picture: load("foe-clinger.webp"), scale: 27.147, origin: [167, 210], lights: [["pale", 2.4, 0, 5, 0.5]], edge: 5.5, blast: 6 },
  { picture: load("foe-brood.webp"), scale: 20.815, origin: [332.8, 341], lights: [["yellow", -4, 0, 12, 0.45], ["pale", 7, 0, 4, 0.45]], edge: 11, blast: 13 },
  { picture: load("foe-spitter.webp"), scale: 29.195, origin: [203, 190], lights: [["yellow", -2.8, 0, 5, 0.6], ["pale", 2.4, 0, 2.6, 0.5]], edge: 4.6, blast: 6 },
  { picture: load("foe-missile.webp"), scale: 39.423, origin: [131.5, 89], lights: [["yellow", -3.6, 0, 2.6, 0.8]], edge: 3.2, blast: 5 },
];
export const [TICK, MINE, SKIFF, SHIELDBACK, CLINGER, BROOD, SPITTER, MISSILE] = BREEDS.keys();
/** How large one blows up, and how many seconds before a mine or a missile reaches the hull it starts to blink. */
export const blastOf = ({ breed }) => BREEDS[breed].blast;
const BLINKS = 2.5;
/** The smoke behind a missile: how long it stays, in milliseconds, how far apart its puffs are, how wide they get, and where the engine is. */
const SMOKES = 1500, PUFF = 2.2, WIDENS = 2.6, NOZZLE = -3.3;

/** The numbers of the small ones, in the order of `put_swarm` in Blood. `hull` is how much of it is left, up to 1, and `angle` where a shieldback looks. */
export const readSwarm = (next) => Array.from({ length: next() }, () => {
  const one = { id: next(), breed: next(), x: next(), y: next(), vx: next(), vy: next(), hull: next() }, does = next();
  return { ...one, isDigesting: does === 1, isHolding: does === 2, isComing: does === 4, angle: next(), woe: readWoe(next) };
});

/** `view` is what `hold.js` says about the screen. */
export function swarm(view, paint) {
  const { c } = view, drawWoe = woes(c, paint);
  /** For each of them, which way it looks, what was left of it in the last frame, and when it was hit. */
  const seen = new Map();
  let last = 0;
  /** The puffs of smoke behind all missiles, in space, from the oldest on, and where each missile left its last one. */
  let puffs = [];
  const smoked = new Map();
  /** Each kind with its lights at about the size that it is drawn in, because there can be very many, and large pictures are slow. A new one is made when the camera has gone far enough. */
  const ready = new Map();
  function pictureOf(breed, isFed, unit) {
    const { picture, fed, scale, origin, lights } = BREEDS[breed], all = isFed && fed ? [picture, fed] : [picture];
    if (!all.every((one) => one.naturalWidth)) return null;
    const size = Math.min(scale, 1.3 ** Math.ceil(Math.log(unit) / Math.log(1.3))), key = `${breed} ${isFed}`, old = ready.get(key);
    if (old?.size === size) return old;
    const shine = isFed && fed ? [["yellow", -0.5, 0, 3.4, 0.5]] : lights, pad = Math.max(...lights.map(([, , , reach]) => reach)), left = origin[0] / scale + pad, top = origin[1] / scale + pad;
    const canvas = document.createElement("canvas"), to = canvas.getContext("2d");
    [canvas.width, canvas.height] = [(picture.naturalWidth / scale + pad * 2) * size, (picture.naturalHeight / scale + pad * 2) * size].map(Math.ceil);
    to.scale(size, size);
    to.translate(left, top);
    to.imageSmoothingQuality = "high";
    for (const one of all) to.drawImage(one, -origin[0] / scale, -origin[1] / scale, one.naturalWidth / scale, one.naturalHeight / scale);
    for (const [light, x, y, reach, strong] of shine) {
      to.globalAlpha = strong;
      to.drawImage(glows[light], x - reach, y - reach, reach * 2, reach * 2);
    }
    const it = { canvas, size, left, top, wide: canvas.width / size, deep: canvas.height / size };
    ready.set(key, it);
    return it;
  }

  /** The smoke that missiles leave stays where it is in space, so one sees the bends that they flew. `ship` is where ours is there, and how fast. */
  function drawSmoke(swarm, ship, heading, now) {
    const cos = Math.cos(heading), sin = Math.sin(heading), here = new Set();
    const toSpace = (x, y) => [ship.x + (x - WIDE / 2) * cos - (y - DEEP / 2) * sin, ship.y + (x - WIDE / 2) * sin + (y - DEEP / 2) * cos];
    const toDeck = (x, y) => [WIDE / 2 + (x - ship.x) * cos + (y - ship.y) * sin, DEEP / 2 + (y - ship.y) * cos - (x - ship.x) * sin];
    for (const { id, breed, x, y } of swarm) if (breed === MISSILE) {
      here.add(id);
      const look = seen.get(id)?.look ?? 0, [px, py] = toSpace(x + Math.cos(look) * NOZZLE, y + Math.sin(look) * NOZZLE), old = smoked.get(id) ?? { x: px, y: py, n: 0, at: now }, far = Math.hypot(px - old.x, py - old.y), count = Math.floor(far / PUFF);
      smoked.set(id, old);
      // After a pause or a jump, it begins again.
      if (count > 40) Object.assign(old, { x: px, y: py });
      else for (let i = 1; i <= count; i++) {
        const part = (i * PUFF) / far;
        puffs.push({ x: old.x + (px - old.x) * part, y: old.y + (py - old.y) * part, at: old.at + (now - old.at) * part, one: id * 7 + old.n++ });
        if (i === count) Object.assign(old, { x: old.x + (px - old.x) * part, y: old.y + (py - old.y) * part });
      }
      old.at = now;
    }
    for (const id of smoked.keys()) if (!here.has(id)) smoked.delete(id);
    puffs = puffs.filter(({ at }) => now - at < SMOKES);
    for (const { x, y, at, one } of puffs) {
      const part = Math.max(0, now - at) / SMOKES, [dx, dy] = toDeck(x, y), [px, py] = view.onScreen(dx, dy), wide = 0.9 + WIDENS * Math.sqrt(part) * (0.7 + 0.6 * dice(one)), out = wide * view.scale;
      if (px < -out || py < -out || px > view.width + out || py > view.height + out) continue;
      const drift = part * 1.6, way = dice(one + 0.5) * 7;
      c.globalAlpha = 0.34 * (1 - part) ** 1.5;
      c.drawImage(glows.steam, dx + Math.cos(way) * drift - wide, dy + Math.sin(way) * drift - wide, wide * 2, wide * 2);
      // Still hot right behind it
      if (part > 0.22) continue;
      const hot = 1 - part / 0.22, reach = 0.5 + 1.2 * hot;
      c.globalAlpha = 0.85 * hot;
      c.drawImage(hot > 0.6 ? glows.yellow : glows.ember, dx - reach, dy - reach, reach * 2, reach * 2);
    }
    c.globalAlpha = 1;
  }

  return {
    /** All of them, on our deck. `ship` is where ours is in space, and how fast it flies there, as `{ x, y, vx, vy }`. */
    draw({ swarm, heading }, ship, now) {
      const part = 1 - Math.exp(-9 * Math.min(0.1, (now - last) / 1000)), far = view.scale < 4 ? 1.35 * Math.min(1.6, Math.max(1, Math.sqrt(2.6 / view.scale))) : 1, sin = Math.sin(view.lean), cos = Math.cos(view.lean);
      last = now;
      const ours = Math.cos(heading), aslant = Math.sin(heading), alongX = ship.vx * ours + ship.vy * aslant, alongY = ship.vy * ours - ship.vx * aslant;
      // The pictures are nearly as large as they are drawn, so this looks the same, and is much quicker without a graphics card.
      c.imageSmoothingQuality = "low";
      const here = new Set(swarm.map(({ id }) => id));
      for (const id of seen.keys()) if (!here.has(id)) seen.delete(id);
      drawSmoke(swarm, ship, heading, now);
      for (const one of swarm) {
        const { id, breed, x, y, vx, vy, hull, isDigesting, isHolding, isComing } = one, { edge, spins } = BREEDS[breed];
        // They look where they fly through space, so those that we leave behind still look at us, and what holds on looks at the hull. A shieldback looks where its wall is.
        const to = breed === SHIELDBACK ? one.angle : spins ? (now / 1000) * spins + id : isHolding ? Math.atan2(vy, vx) : Math.atan2(vy + alongY, vx + alongX), state = seen.get(id) ?? { look: to, hull, hitAt: -1000 };
        seen.set(id, state);
        state.look = breed === SHIELDBACK || spins ? to : turn(state.look, to, part);
        if (hull < state.hull - 0.004) state.hitAt = now;
        state.hull = hull;
        const [px, py] = view.onScreen(x, y), out = edge * 2.4 * far * view.scale;
        if (px < -out || py < -out || px > view.width + out || py > view.height + out) continue;
        // On a small screen, and from far away at the helm, the small ones are a bit larger than they are, or one would hardly see them.
        const larger = edge < 4 ? far : 1, unit = view.scale * larger, it = pictureOf(breed, breed === TICK && (isDigesting || isHolding), unit * devicePixelRatio);
        if (!it) continue;
        const a = Math.cos(state.look) * larger, b = Math.sin(state.look) * larger;
        c.save();
        c.transform(a, b, -b, a, x, y);
        c.drawImage(it.canvas, -it.left, -it.top, it.wide, it.deep);
        // The flame of its engine, which never burns the same
        if (breed === MISSILE) {
          const long = 3.4 + (isStill() ? 0 : 1.4 * dice(Math.floor(now / 40) + id));
          c.drawImage(glows.ember, NOZZLE - long, -1.3, long * 1.3, 2.6);
          c.drawImage(glows.white, NOZZLE - long * 0.45, -0.7, long * 0.7, 1.4);
        }
        // White for a moment when it is hit and doesn't die of it
        const hot = 1 - (now - state.hitAt) / 110;
        if (hot > 0 && edge > 4) {
          c.globalAlpha = hot * 0.5;
          c.drawImage(glows.white, -edge, -edge, edge * 2, edge * 2);
        }
        // A mine or a missile that is about to hit us blinks, and a tick that is about to hold on.
        if (now % 260 < 130 && (isComing || ((breed === MINE || breed === MISSILE) && isSoon(one, breed === MISSILE ? 1 : BLINKS)))) {
          const wide = isComing || breed === MISSILE ? 5 : 8;
          c.globalAlpha = 0.95;
          c.drawImage(glows.ember, -wide, -wide, wide * 2, wide * 2);
        }
        c.restore();
        drawWoe(one.woe, x, y, edge * larger, id, now);
      }
      c.globalAlpha = 1;
      c.imageSmoothingQuality = "high";
    },
  };
}

/** Whether a mine or a missile gets to our hull within so many seconds, if nobody does anything. The hull is about 68 long and 17 wide to each side of its middle. */
function isSoon({ x, y, vx, vy }, within) {
  for (let time = 0; time <= within; time += 0.5) if (Math.abs(x + vx * time - 35) < 74 && Math.abs(y + vy * time - 11) < 24) return true;
  return false;
}

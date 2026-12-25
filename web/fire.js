// Fires on board. How they grow and spread is in `live/fire.blood`, and here is only how they look. As in the flames of our engines, it is puffs that fly again and again, whitest where they come from.

import { el } from "./kit.js";

/** Soft round lights to paint flames with. */
export const glows = Object.fromEntries(Object.entries({ blue: "#2f6bff", pale: "#bfe0ff", white: "#ffe2b8", yellow: "#ff8a3a", ember: "#e03a18", smoke: "#08070a", steam: "#c9d3da" }).map(([name, color]) => {
  const canvas = el("canvas", { width: 64, height: 64 }), c = canvas.getContext("2d"), light = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (const [at, part] of [[0, "ff"], [0.3, "b0"], [0.6, "48"], [0.85, "0c"], [1, "00"]]) light.addColorStop(at, color + part);
  c.fillStyle = light;
  c.fillRect(0, 0, 64, 64);
  return [name, canvas];
}));

/** How many tongues, sparks and puffs of smoke a fire has at its largest. */
const TONGUES = 30, SPARKS = 7, SMOKE = 9;
/** Which way the heat goes, away from whoever looks from above, so that one sees that it rises. */
const RISE = [0.22, -1];
/** How many seconds a fire that is out still dies down, and how long the floor stays black after it. */
const DIES = 0.5, BLACK = 45;
/** How many seconds the picture takes, more or less, to get to a new size. */
const FOLLOWS = 0.25;

/** Always the same number from 0 to 1 for the same `n`. */
export const dice = (n) => {
  const x = Math.sin(n * 12.9898 + 4.1) * 43758.5453;
  return x - Math.floor(x);
};
export const smooth = (from, to, x) => {
  const part = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return part * part * (3 - 2 * part);
};
/** Soft noise from 0 to 1. */
export function noise(x, y, own) {
  const [x0, y0] = [Math.floor(x), Math.floor(y)], [fx, fy] = [smooth(0, 1, x - x0), smooth(0, 1, y - y0)], at = (i, k) => dice((x0 + i) * 7.13 + (y0 + k) * 31.7 + own * 101.3);
  return (at(0, 0) * (1 - fx) + at(1, 0) * fx) * (1 - fy) + (at(0, 1) * (1 - fx) + at(1, 1) * fx) * fy;
}
/** A picture of which `paint(x, y)` gives each pixel as `[red, green, blue, alpha]`, all from 0 to 1. */
export function bake(wide, high, paint) {
  const canvas = el("canvas", { width: wide, height: high }), c = canvas.getContext("2d"), image = c.createImageData(wide, high);
  for (let y = 0; y < high; y++) for (let x = 0; x < wide; x++) image.data.set(paint((x + 0.5) / wide, (y + 0.5) / high).map((part) => part * 255), (y * wide + x) * 4);
  c.putImageData(image, 0, 0);
  return canvas;
}

/** Colors of heat, from the root of a tongue to its tip: `#ffe2b8` and duller. */
const HEAT = { white: [[1, 0.93, 0.78], [1, 0.58, 0.2]], yellow: [[1, 0.66, 0.28], [0.95, 0.27, 0.09]], ember: [[0.95, 0.32, 0.11], [0.55, 0.08, 0.05]] };
/** Tongues of fire that point up, with torn edges, four of each color. */
const tongues = Object.fromEntries(Object.entries(HEAT).map(([name, [root, tip]]) => [name, [0, 1, 2, 3].map((own) => bake(48, 80, (x, y) => {
  const up = 1 - y, bent = (x - 0.5) * 2 + (noise(up * 2.4, own, 3) - 0.5) * 1.1 * up;
  // Round below, and pointed above
  const wide = 0.78 * Math.sqrt(Math.min(1, up * 5)) * (1 - up) ** 0.75, torn = (noise(x * 5, y * 5, own) - 0.5) * 0.5 + (noise(x * 11, y * 9, own + 9) - 0.5) * 0.25;
  const inside = smooth(0, 0.42, wide - Math.abs(bent) + torn * (0.25 + up) * smooth(0, 0.2, up)) * smooth(0, 0.08, x) * smooth(0, 0.08, 1 - x) * smooth(0, 0.06, up);
  return [...root.map((from, i) => from + (tip[i] - from) * smooth(0.1, 0.75, up)), inside];
}))]));
/** The black floor under a fire, and what still glows in its cracks. */
export const [soot, cracks] = [
  bake(96, 96, (x, y) => {
    const far = Math.hypot(x - 0.5, y - 0.5) * 2, edge = noise(x * 6, y * 6, 1) * 0.5 + noise(x * 15, y * 15, 2) * 0.25;
    return [0.02, 0.016, 0.02, 0.96 * smooth(0, 0.4, 1.15 - far - edge * 0.8)];
  }),
  bake(96, 96, (x, y) => {
    const far = Math.hypot(x - 0.5, y - 0.5) * 2, bent = noise(x * 13, y * 13, 5) * 0.65 + noise(x * 29, y * 29, 7) * 0.35, line = 1 - Math.abs(bent - 0.5) * 20, hot = noise(x * 7, y * 7, 6);
    return [0.95, 0.16 + 0.26 * hot, 0.06, 0.75 * smooth(0, 1, line) * smooth(0.35, 0.8, hot) * smooth(0, 0.6, 0.8 - far)];
  }),
];

/** The numbers of the fires, in the order of `put_fires` in Blood. */
export const readFires = (next) => Array.from({ length: next() }, () => ({ x: next(), y: next(), size: next() }));

/** So near to a post, and from this size on, a fire keeps everyone from working there: `BLOCKS` and `BLAZE` in live/fire.blood. */
const BLOCKS = 2.2, BLAZE = 0.125;
export const isBlaze = ({ size }) => size >= BLAZE;
/** Whether nobody can work at a post, because it burns. */
export const isBurning = (all, { x, y }) => all.some((one) => isBlaze(one) && Math.hypot(one.x - x, one.y - y) < BLOCKS);

export function fires(c) {
  /** Each fire as it is drawn, also for a while after it is out: `{ x, y, size, black, own, age, foamed }`. `black` is how large it has been, and `age` how many seconds it is out. */
  let shown = [], last = 0, time = 0;
  /** A picture around a place, so long and wide to each side. */
  const put = (picture, x, y, wide, high, strong) => {
    if (strong < 0.01) return;
    c.globalAlpha = Math.min(1, strong);
    c.drawImage(picture, x - wide, y - high, wide * 2, high * 2);
  };
  /** How far its flames stand to each side. A small one is only a spot. */
  const reachOf = (size) => 0.4 + 1.05 * size ** 0.7;

  return {
    /** The floor under them, black and with glowing cracks. This also moves them on, so it comes before `draw`. */
    drawFloor(all, now) {
      const seconds = Math.min(0.1, (now - last) / 1000);
      last = now;
      time = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : now;
      const left = new Set(all);
      for (const one of shown) {
        const real = all.find((fire) => left.has(fire) && Math.hypot(fire.x - one.x, fire.y - one.y) < 1);
        left.delete(real);
        one.age = real ? 0 : one.age + seconds;
        const to = real?.size ?? 0, part = 1 - Math.exp(-seconds / (real ? FOLLOWS : DIES / 3));
        // Foam makes it smaller much faster than it ever grows.
        one.foamed += ((to < one.size - 0.02 ? 1 : 0) - one.foamed) * (1 - Math.exp(-seconds / 0.3));
        one.size += (to - one.size) * part;
        one.black = real ? Math.max(one.black, one.size) : one.black;
      }
      for (const { x, y } of left) shown.push({ x, y, size: 0, black: 0, own: dice(x * 3.1 + y * 7.7) * 50, age: 0, foamed: 0 });
      shown = shown.filter(({ age }) => age < BLACK);
      c.save();
      for (const { x, y, size, black, own, age } of shown) {
        const reach = 0.8 + 1.7 * black;
        c.save();
        c.translate(x, y);
        c.rotate(own);
        put(soot, 0, 0, reach, reach, 0.9 * Math.min(1, black * 5) * (1 - smooth(BLACK * 0.5, BLACK, age)));
        // They glow on for some seconds.
        c.globalCompositeOperation = "lighter";
        put(cracks, 0, 0, reach, reach, (0.75 + 0.25 * Math.sin(time / 210 + own)) * Math.max(Math.min(1, size * 4), Math.min(1, black * 3) * Math.exp(-age / 4)));
        c.restore();
      }
      c.restore();
    },

    /** The flames, and their light on everything around, of those that `isSeen({ x, y }, far)` says are on the screen. */
    draw(isSeen) {
      c.save();
      const lit = shown.filter((one) => one.size > 0.004 && isSeen(one, reachOf(one.size) * 4.4));
      // First all smoke, or that of one fire would lie on the flames of the next.
      for (const { x, y, size, own, foamed } of lit) {
        const reach = reachOf(size);
        for (let i = 0; i < SMOKE; i++) {
          const turn = time / 2600 + i / SMOKE + own, part = turn % 1, one = Math.floor(turn) * 17 + i * 5.3 + own, far = reach * (0.7 + 3 * part), wide = reach * (0.35 + 0.8 * part);
          put(foamed > 0.3 ? glows.steam : glows.smoke, x + RISE[0] * far + (dice(one) - 0.5) * reach * (1 + part), y + RISE[1] * far, wide, wide, Math.sin(part * Math.PI) * (foamed > 0.3 ? 0.35 * foamed : 0.6 * Math.min(1, 0.25 + size)));
        }
      }
      c.globalCompositeOperation = "lighter";
      for (const { x, y, size, own } of lit) {
        const reach = reachOf(size), flicker = 1 + 0.07 * Math.sin(time / 47 + own) + 0.06 * Math.sin(time / 21 + own * 3) + 0.05 * Math.sin(time / 130 + own * 2);
        // On the floor and the walls
        put(glows.ember, x, y - reach * 0.2, reach * 4.4, reach * 4.4, (0.12 + 0.3 * size) * flicker);
        put(glows.yellow, x, y, reach * 1.7, reach * 1.5, (0.1 + 0.28 * size) * flicker);
        const count = Math.round(5 + (TONGUES - 5) * size);
        for (let i = 0; i < count; i++) {
          // Each comes up again and again, at another place each time.
          const turn = time / (620 + 260 * dice(i + own)) + i * 0.618 + own, part = turn % 1, one = Math.floor(turn) * 3.7 + i * 11.3 + own, way = dice(one) * Math.PI * 2, out = Math.sqrt(dice(one + 1));
          const sx = Math.cos(way) * out, sy = Math.sin(way) * out * 0.8, middle = 1 - out, high = reach * (0.42 + 0.5 * middle + 0.25 * dice(one + 2)) * (0.35 + 0.65 * Math.sin(Math.min(1, part * 1.5) * Math.PI * 0.5)) * flicker, up = reach * 0.75 * part ** 1.3;
          const heat = middle * 0.8 + size * 0.55 - part * 0.75, color = heat > 0.42 ? "white" : heat > 0.02 ? "yellow" : "ember";
          c.save();
          // Those at the edge lean outwards, and all of them sway.
          c.translate(x + sx * reach * 0.8 + RISE[0] * up, y + sy * reach * 0.8 + RISE[1] * up);
          c.rotate(sx * 0.55 + RISE[0] + 0.22 * Math.sin(time / 170 + i * 2.1 + own));
          put(tongues[color][i % 4], 0, -high * 0.7, high * (0.5 - 0.18 * part), high, Math.min(1, part * 7) * (1 - part) ** 0.8 * 0.85);
          c.restore();
        }
        for (let i = 0; i < SPARKS * Math.min(1, size * 1.6); i++) {
          const turn = time / (900 + 500 * dice(i * 3 + own)) + i * 0.41 + own, part = turn % 1, one = Math.floor(turn) * 5.1 + i * 7.7 + own, far = reach * (0.4 + 2.6 * part), aside = (dice(one) - 0.5) * reach * 1.6 + Math.sin(part * 7 + one) * 0.25;
          put(glows[part < 0.5 ? "white" : "yellow"], x + RISE[0] * far + aside, y + RISE[1] * far, 0.11, 0.11, 1.4 * (1 - part));
        }
      }
      c.restore();
    },
  };
}

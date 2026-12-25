// What a hit does to the ship, and how it looks: the blast on the hull, what flies off, the black mark that stays, the holes inside, and the plates that get welded on them.
// Where shells land and holes are is in `live/battle.blood`, and here is nothing that anyone could hit or patch.

import { bake, cracks, dice, glows, noise, smooth, soot } from "./fire.js";

/** Moments to patch a hole of a shell and one of a tick: `PATCH` in live/battle.blood and `BITE` in live/swarm.blood. */
const PATCH = 50, BITE = 20;
/** How many seconds shards fly, and how long marks on the hull and plates over holes stay. */
const FLIES = 2.6, STAYS = 45;
/** The way that light comes from, as everywhere. */
const SUN = [-0.6, -0.8];

/** Clouds of fire with torn edges, four of each color, brighter in some places than in others. */
const clouds = Object.fromEntries(Object.entries({ white: [[1, 0.95, 0.82], [1, 0.62, 0.24]], yellow: [[1, 0.68, 0.3], [0.93, 0.27, 0.09]], ember: [[0.9, 0.3, 0.11], [0.42, 0.06, 0.04]] }).map(([name, [hot, cool]]) => [name, [0, 1, 2, 3].map((own) => bake(72, 72, (x, y) => {
  const far = Math.hypot(x - 0.5, y - 0.5) * 2, torn = noise(x * 5, y * 5, own) * 0.6 + noise(x * 11, y * 11, own + 5) * 0.4, inside = smooth(0, 0.55, 1.05 - far - torn * 0.75), heat = smooth(0.1, 0.8, inside * 0.75 + (0.5 - torn) * 0.7);
  return [...cool.map((from, i) => from + (hot[i] - from) * heat), inside * (0.45 + 0.55 * heat) * smooth(0, 0.15, 1 - far)];
}))]));

/** The wave of a blast, thin outside and gone towards the middle. */
const wave = bake(96, 96, (x, y) => {
  const far = Math.hypot(x - 0.5, y - 0.5) * 2;
  return [1, 0.8, 0.6, far < 0.9 ? smooth(0.7, 0.9, far) ** 2 : 1 - smooth(0.9, 0.98, far)];
});
/** A hole reaches so far in its picture, which is twice as wide to each side. */
const HOLE = 0.5;
/** Four holes, each as the metal around it, bent up and scorched, and as the edge that glows. */
const holes = [0, 1, 2, 3].map((own) => {
  // How far the edge is on each side: a few long tears, and small teeth between them.
  const edge = (way, more) => {
    const x = Math.cos(way) * 1.5 + 9, y = Math.sin(way) * 1.5 + 9, tears = noise(x * 1.7, y * 1.7, own + 20), teeth = noise(x * 5, y * 5, own + 30);
    return HOLE * (0.55 + 0.6 * tears + 0.32 * teeth) * (1 + more * (0.5 + 1.1 * noise(x * 3.3, y * 3.3, own + 40)));
  };
  // Each side only once, as this is the slow part.
  const [inners, outers] = [0, 0.42].map((more) => Array.from({ length: 720 }, (_, i) => edge((i / 360) * Math.PI, more))), sideOf = (way) => Math.floor((way / Math.PI + 2) * 360) % 720;
  const at = (x, y) => [(x - 0.5) * 2, (y - 0.5) * 2].concat(Math.hypot(x - 0.5, y - 0.5) * 2, Math.atan2(y - 0.5, x - 0.5));
  return {
    metal: bake(160, 160, (x, y) => {
      const [dx, dy, far, way] = at(x, y), inner = inners[sideOf(way)], outer = outers[sideOf(way)], hole = 1 - smooth(inner - 0.02, inner + 0.02, far), rim = 1 - smooth(outer - 0.03, outer + 0.03, far);
      // In the hole itself, nothing else shows.
      const burnt = hole === 1 ? 0 : 0.85 * (1 - smooth(outer * 0.8, 0.98, far + 0.22 * (noise(x * 9, y * 9, own + 50) - 0.5)));
      // The metal stands up around the hole, so the side away from the sun gets its light.
      const light = 0.5 - 0.5 * ((dx * SUN[0] + dy * SUN[1]) / (far || 1)), ridge = 1 - Math.abs((far - inner) / (outer - inner || 1) - 0.45) * 1.5, grain = hole === 1 || rim === 0 ? 0 : noise(way * 9 + 40, far * 4, own + 60);
      const steel = (0.05 + 0.4 * light * Math.max(0, ridge) + 0.1 * grain) * (1 - hole), alpha = Math.max(hole, rim, burnt);
      // A few stars, far below
      const star = hole * (dice(Math.floor(x * 80) * 3.1 + Math.floor(y * 80) * 7.7 + own) > 0.994 ? 0.35 : 0);
      return [star + steel * 0.95 * rim, star + steel * 0.93 * rim, star + steel * rim, alpha];
    }),
    heat: bake(160, 160, (x, y) => {
      const [, , far, way] = at(x, y), from = far - inners[sideOf(way)], line = from < 0 ? smooth(-0.05, 0, from) : Math.exp(-from * 26), hot = line < 0.004 ? 0 : 0.55 + 0.45 * noise(way * 4 + 20, 1, own + 70);
      return [1, 0.2 + 0.55 * line ** 3 * hot, 0.07 + 0.4 * line ** 6 * hot, line * hot * smooth(0, 0.1, 1 - far)];
    }),
  };
});
/** A plate over a hole: steel with cut corners and rivets, and the seam around it as it glows. It reaches to 0.8 of its picture. */
const cut = (x, y) => Math.max(Math.abs(x), Math.abs(y), (Math.abs(x) + Math.abs(y)) * 0.74);
const [plate, seam] = [
  bake(128, 128, (x, y) => {
    const [dx, dy] = [(x - 0.5) * 2, (y - 0.5) * 2], far = cut(dx, dy), worn = noise(x * 7, y * 7, 3) * 0.5 + noise(x * 30, y * 4, 4) * 0.5;
    const rivet = Math.min(...[[-1, -0.45], [-1, 0.45], [1, -0.45], [1, 0.45], [-0.45, -1], [0.45, -1], [-0.45, 1], [0.45, 1]].map(([a, b]) => Math.hypot(dx - a * 0.62, dy - b * 0.62)));
    const edge = smooth(0.7, 0.78, far) * (dx * SUN[0] + dy * SUN[1] > 0 ? 0.13 : -0.1), gray = 0.2 + 0.09 * worn + edge + (rivet < 0.06 ? 0.12 : rivet < 0.09 ? -0.1 : 0);
    return [gray * 0.98, gray, gray * 1.08, Math.max(1 - smooth(0.78, 0.82, far), 0.6 * (1 - smooth(0.8, 0.98, far)))];
  }),
  bake(128, 128, (x, y) => {
    const far = Math.abs(cut((x - 0.5) * 2, (y - 0.5) * 2) - 0.8), line = Math.exp(-far * 22) * (0.7 + 0.3 * noise(x * 24, y * 24, 8));
    return [1, 0.25 + 0.6 * line ** 2, 0.08 + 0.5 * line ** 4, line * smooth(0, 0.08, 0.2 - far)];
  }),
];

export function damage(c) {
  /** Everything that blows up: `{ x, y, at, size, way, isHull, own }`. `way` is where it flies to, or null for all around, and `isHull` says that shards of our plates come off. */
  let blasts = [], marks = [], knocks = [];
  /** Holes as they are drawn: `{ x, y, own, full, done, age, weld, closed }`. `full` is how much there was to patch, `done` how much of that is, up to 1, `weld` how much somebody works on it, and `closed` how many seconds its plate is on. */
  let shown = null, last = 0, count = 0;
  const isStill = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const put = (picture, x, y, reach, strong) => {
    if (strong < 0.01 || reach <= 0) return;
    c.globalAlpha = Math.min(1, strong);
    c.drawImage(picture, x - reach, y - reach, reach * 2, reach * 2);
  };
  /** How many seconds a blast goes on, without its shards. */
  const lasts = (size) => (size < 3 ? 0.4 : 0.8 + size * 0.07);
  /** How far something is after so many seconds, when it would get 1 far and slows down. */
  const slows = (age, quick) => 1 - Math.exp(-Math.max(0, age) * quick);

  return {
    get count() {
      return blasts.length;
    },

    /** Something blows up. */
    blast({ x, y, at, size, way = null, isHull = false }) {
      const own = (count = (count + 1) % 997) * 3.7;
      blasts.push({ x, y, at, size, way, isHull, own });
      if (isHull) marks.push({ x, y, at, own });
      if (marks.length > 24) marks.shift();
    },

    /** The ship gets a knock that way. */
    knock(way, strong, at) {
      knocks.push({ way, strong, at });
    },
    /** How far the picture is off from that, in pixels: a push, and then it swings back. */
    swing(now) {
      knocks = knocks.filter(({ at }) => now - at < 900);
      if (isStill()) return [0, 0];
      let [x, y] = [0, 0];
      for (const { way, strong, at } of knocks) {
        const age = Math.max(0, now - at) / 1000, far = 11 * strong * Math.exp(-age * 7) * Math.sin(age * 42), aside = 3 * strong * Math.exp(-age * 6) * Math.sin(age * 71);
        x += Math.cos(way) * far - Math.sin(way) * aside;
        y += Math.sin(way) * far + Math.cos(way) * aside;
      }
      return [x, y];
    },

    /** Where the hull was hit, it is black for a while, and glows at first. */
    drawMarks(now) {
      marks = marks.filter(({ at }) => now - at < STAYS * 1000);
      c.save();
      for (const { x, y, at, own } of marks) {
        const age = Math.max(0, now - at) / 1000;
        c.save();
        c.translate(x, y);
        c.rotate(own);
        put(soot, 0, 0, 2, 0.95 * smooth(0, 0.12, age) * (1 - smooth(STAYS * 0.5, STAYS, age)));
        c.globalCompositeOperation = "lighter";
        put(glows.ember, 0, 0, 1.7, 0.8 * Math.exp(-age * 1.1));
        put(cracks, 0, 0, 2, 1.3 * Math.exp(-age / 5));
        c.restore();
      }
      c.restore();
    },

    /** The holes in the deck, the air that goes out through them, and the plates over those that are patched. `roomOf` gives the walls around a place, `[x0, y0, x1, y1]`, and how much air is left there. */
    drawHoles(all, now, roomOf) {
      const seconds = Math.min(0.1, (now - last) / 1000), left = new Set(all), isNew = shown !== null, time = isStill() ? 0 : now;
      last = now;
      shown ??= [];
      for (const one of shown) {
        one.age += seconds;
        const real = one.closed ? null : [...left].find((hole) => Math.hypot(hole.x - one.x, hole.y - one.y) < 0.5);
        left.delete(real);
        const done = real ? Math.max(0, 1 - real.left / one.full) : 1, isWorked = done > one.done + 0.004;
        one.done += (done - one.done) * (1 - Math.exp(-seconds * 14));
        one.weld += ((isWorked && !one.closed ? 1 : 0) - one.weld) * (1 - Math.exp(-seconds * (isWorked ? 20 : 5)));
        if (!real) one.closed += seconds;
      }
      for (const { x, y, left: more } of left) shown.push({ x, y, own: dice(x * 5.3 + y * 9.1) * 50, full: more > BITE ? PATCH : BITE, done: 0, age: isNew ? 0 : 9, weld: 0, closed: 0 });
      shown = shown.filter(({ closed }) => closed < STAYS);
      c.save();
      // Plates that are on are part of the floor, so a new hole can be over one.
      for (const { x, y, own, full, done, age, weld, closed } of [...shown].sort((a, b) => b.closed - a.closed)) {
        const reach = full > BITE ? 1.15 : 0.72, large = reach * (age < 0.3 ? 1 - Math.exp(-age * 16) * Math.cos(age * 22) : 1), { metal, heat } = holes[Math.floor(own) % 4], fades = 1 - smooth(STAYS * 0.6, STAYS, closed);
        if (closed < 0.5) {
          // Its light on the floor comes first, so that the hole itself stays black.
          c.globalCompositeOperation = "lighter";
          put(glows.ember, x, y, large * 2.6, 0.14 + 0.5 * Math.exp(-age * 2));
          c.globalCompositeOperation = "source-over";
          put(metal, x, y, large / HOLE, 1);
          c.globalCompositeOperation = "lighter";
          const strong = 0.62 + 0.1 * Math.sin(time / 420 + own) + 1.1 * Math.exp(-age * 1.3);
          put(heat, x, y, large / HOLE, strong);
          if (strong > 1) put(heat, x, y, large / HOLE, strong - 1);
          c.globalCompositeOperation = "source-over";
          if (time && !closed) {
            // Dust and mist that the air takes along, quicker the nearer it gets.
            const [[x0, y0, x1, y1], air] = roomOf(x, y), strong = Math.min(1, air * 1.3) * (1 - done) * Math.min(1, age * 3);
            c.lineCap = "round";
            c.strokeStyle = "#cfe6f2";
            for (let i = 0; i < (full > BITE ? 30 : 14); i++) {
              const turn = time / (620 + 380 * dice(i + own)) + dice(i * 3 + own) * 9, part = turn % 1, one = Math.floor(turn) * 7.3 + i * 13.1 + own, way = dice(one) * Math.PI * 2, from = reach * (2.1 + 1.7 * dice(one + 1));
              const spot = (part) => {
                const far = from * (1 - part ** 2.2) + 0.1, bent = way + 0.9 * part ** 2;
                return [x + Math.cos(bent) * far, y + Math.sin(bent) * far];
              }, [sx, sy] = spot(0);
              if (sx < x0 || sx > x1 || sy < y0 || sy > y1) continue;
              c.globalAlpha = 0.85 * strong * Math.sin(part * Math.PI) ** 0.7 * (0.4 + 0.6 * dice(one + 2));
              c.lineWidth = 0.035 + 0.05 * dice(one + 3);
              c.beginPath();
              c.moveTo(...spot(Math.max(0, part - 0.1)));
              c.lineTo(...spot(part - 0.05 > 0 ? part - 0.05 : 0));
              c.lineTo(...spot(part));
              c.stroke();
            }
          }
        }
        if (done < 0.01) continue;
        // The plate comes on bit by bit, around as the weld goes.
        const wide = (reach * 1.12) / 0.8, to = -Math.PI / 2 + Math.min(1, done) * Math.PI * 2, isWhole = closed > 0 && done > 0.98;
        c.save();
        if (!isWhole) {
          c.beginPath();
          c.moveTo(x, y);
          c.arc(x, y, wide * 1.5, -Math.PI / 2, to);
          c.closePath();
          c.clip();
        }
        put(plate, x, y, wide, fades);
        c.globalCompositeOperation = "lighter";
        put(seam, x, y, wide, closed ? 0.9 * Math.exp(-closed / 1.6) : 0.25 + 0.65 * weld);
        c.restore();
        if (closed > 0.4) continue;
        // How far it is, in the color of what hands can use
        c.globalAlpha = 1 - closed / 0.4;
        c.strokeStyle = "#eadccb";
        c.lineCap = "round";
        c.lineWidth = 0.1;
        c.beginPath();
        c.arc(x, y, wide * 1.12, -Math.PI / 2, to);
        c.stroke();
        if (weld < 0.05 || !time) continue;
        // The weld itself, with sparks that jump off it
        const far = (reach * 1.12) / Math.max(Math.abs(Math.cos(to)), Math.abs(Math.sin(to)), (Math.abs(Math.cos(to)) + Math.abs(Math.sin(to))) * 0.74), wx = x + Math.cos(to) * far, wy = y + Math.sin(to) * far, flicker = 0.75 + 0.25 * Math.sin(time / 19) * Math.sin(time / 31);
        c.globalCompositeOperation = "lighter";
        put(glows.yellow, wx, wy, 1.5, 0.5 * weld * flicker);
        put(glows.white, wx, wy, 0.42, 1.6 * weld * flicker);
        c.strokeStyle = "#ffcf8a";
        c.lineWidth = 0.045;
        for (let i = 0; i < 9; i++) {
          const turn = time / (190 + 160 * dice(i + own)) + i * 0.37, part = turn % 1, one = Math.floor(turn) * 5.9 + i * 3.3 + own, way = dice(one) * Math.PI * 2, long = 0.5 + 1.1 * dice(one + 1), a = long * slows(part, 3), b = long * slows(part - 0.16, 3);
          c.globalAlpha = weld * (1 - part);
          c.beginPath();
          c.moveTo(wx + Math.cos(way) * a, wy + Math.sin(way) * a);
          c.lineTo(wx + Math.cos(way) * b, wy + Math.sin(way) * b);
          c.stroke();
        }
        c.globalCompositeOperation = "source-over";
      }
      c.restore();
    },

    /** Everything that blows up. A pixel is so large, which no spark is thinner than. */
    drawBlasts(now, pixel) {
      blasts = blasts.filter(({ at, size, isHull }) => now - at < (isHull ? FLIES : lasts(size)) * 1000);
      const isMoving = !isStill();
      c.save();
      c.lineCap = "round";
      for (const { x, y, at, size, way, isHull, own } of blasts) {
        const age = (now - at) / 1000, long = lasts(size), isSmall = size < 3;
        if (age < 0) continue;
        /** A way for one of its parts, most of them where it all flies to. */
        const wayOf = (n, wide) => (way === null ? dice(n) * Math.PI * 2 : way + (dice(n) + dice(n + 0.5) - 1) * wide);
        if (isHull && isMoving) for (let i = 0; i < 9; i++) {
          // Pieces of plates, that tumble away and never slow down, as nothing out there stops them.
          const n = own + i * 4.1, to = wayOf(n, 1.5), far = 0.5 + age * (2 + 7 * dice(n + 1) ** 2), turn = dice(n + 2) * 6 + age * (dice(n + 3) - 0.5) * 9, big = 0.16 + 0.34 * dice(n + 4) ** 2;
          c.save();
          c.translate(x + Math.cos(to) * far, y + Math.sin(to) * far);
          c.rotate(turn);
          c.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(age * 3 * dice(n + 5) + n)));
          c.globalAlpha = 1 - smooth(FLIES * 0.55, FLIES, age);
          c.beginPath();
          for (const [k, corner] of [0.2, 1.7, 3, 4.4].entries()) c.lineTo(Math.cos(corner) * big * (0.7 + 0.6 * dice(n + k)), Math.sin(corner) * big * (0.6 + 0.6 * dice(n + k + 9)));
          c.closePath();
          c.fillStyle = i % 4 === 1 ? "#6f1a20" : "#4b4f5b";
          c.fill();
          // Their torn edges are hot at first.
          c.strokeStyle = age < 0.5 + dice(n + 6) ? "#ff7a3a" : "#8a8f9c";
          c.lineWidth = Math.max(0.05, pixel);
          c.stroke();
          c.restore();
        }
        if (age > long) continue;
        const part = age / long, puffs = isSmall ? 4 : Math.round(9 + size * 1.6);
        // Dark smoke, that shows once the fire is thin
        if (!isSmall) for (let i = 0; i < 7; i++) {
          const n = own + i * 6.7 + 50, to = wayOf(n, 2.4), far = size * (0.15 + 0.55 * dice(n + 1)) * slows(age, 2.6);
          put(glows.smoke, x + Math.cos(to) * far, y + Math.sin(to) * far, size * (0.25 + 0.4 * slows(age, 3)), 0.6 * smooth(0.08, 0.4, part) * (1 - smooth(0.5, 1, part)));
        }
        c.globalCompositeOperation = "lighter";
        // Its light on everything around
        put(glows.ember, x, y, size * 2.4, 0.4 * Math.exp(-age * 6));
        put(glows.yellow, x, y, size * 1.5, 0.35 * Math.exp(-age * 8));
        for (let i = 0; i < puffs; i++) {
          const n = own + i * 5.3, to = wayOf(n, 2.6), far = size * 0.62 * Math.sqrt(dice(n + 1)) * slows(age, isSmall ? 14 : 7), burns = long * (0.4 + 0.5 * dice(n + 2)), gone = age / burns;
          if (gone >= 1) continue;
          const heat = 1 - gone * 1.25 - 0.35 * dice(n + 3), color = heat > 0.45 ? "white" : heat > 0.05 ? "yellow" : "ember", reach = size * (0.16 + 0.17 * dice(n + 4)) * (0.55 + 1.05 * slows(age, 6));
          c.save();
          c.translate(x + Math.cos(to) * far, y + Math.sin(to) * far);
          c.rotate(n + (dice(n + 5) - 0.5) * age * 3);
          put(clouds[color][i % 4], 0, 0, reach, 0.95 * (1 - gone) ** 0.9);
          c.restore();
        }
        put(glows.white, x, y, size * (isSmall ? 0.6 : 0.75), 1.6 * Math.exp(-age * 20));
        if (isMoving) {
          // A soft wave runs ahead of it, and sparks.
          if (!isSmall) put(wave, x, y, size * 1.5 * slows(age, 8), 0.3 * Math.exp(-age * 9));
          for (let i = 0; i < (isSmall ? 6 : 12 + size * 2); i++) {
            const n = own + i * 2.9 + 200, burns = long * (0.35 + 0.65 * dice(n + 2)), gone = age / burns;
            if (gone >= 1) continue;
            const to = wayOf(n, 1.9), most = size * (0.5 + 1.5 * dice(n + 1)), a = most * slows(age, 5), b = most * slows(age - 0.05, 5);
            c.globalAlpha = (1 - gone) ** 0.6;
            c.strokeStyle = gone < 0.3 ? "#fff0d0" : gone < 0.65 ? "#ff9a4a" : "#e0401c";
            c.lineWidth = Math.max(pixel, 0.09 * (1 - gone));
            c.beginPath();
            c.moveTo(x + Math.cos(to) * a, y + Math.sin(to) * a);
            c.lineTo(x + Math.cos(to) * b, y + Math.sin(to) * b);
            c.stroke();
          }
        }
        c.globalCompositeOperation = "source-over";
      }
      c.restore();
    },
  };
}

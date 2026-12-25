// What a hit does to the ship, and how it looks: the blast on the hull, what flies off, and the black mark that stays.
// Where shells land is in `live/shells.blood`, and here is nothing that anyone could hit.

import { bake, cracks, dice, glows, noise, smooth, soot } from "./fire.js";

/** How many seconds shards fly, and how long marks on the hull stay. */
const FLIES = 2.6, STAYS = 45;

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

export function damage(c) {
  /** Everything that blows up: `{ x, y, at, size, way, isHull, own }`. `way` is where it flies to, or null for all around, and `isHull` says that shards of our plates come off. */
  let blasts = [], marks = [], knocks = [], count = 0;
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

    /** Someone repairs at `desk`: sparks fly there and outside, where the hull was hit first, and that mark goes sooner. */
    drawWeld(desk, now, seconds) {
      if (marks[0]) marks[0].at -= seconds * 9000;
      const time = isStill() ? 0 : now;
      c.save();
      c.globalCompositeOperation = "lighter";
      c.lineCap = "round";
      for (const [{ x, y }, size, way] of [[desk, 1, 0], ...(marks[0] ? [[marks[0], 1.6, marks[0].y < 11 ? -Math.PI / 2 : Math.PI / 2]] : [])]) {
        // It goes on and off, as whoever welds sets it down again and again.
        const beat = isStill() ? 0.6 : smooth(0.15, 0.4, noise(time / 260, 3, x)) * (0.65 + 0.35 * dice(Math.floor(time / 40)));
        put(glows.ember, x, y, 3.2 * size, 0.55 * beat);
        put(glows.white, x, y, 0.85 * size, 1.3 * beat);
        for (let i = 0; i < 12; i++) {
          const turn = time / (260 + 240 * dice(i + x)) + i * 0.37, part = turn % 1, n = Math.floor(turn) * 3.3 + i * 7.9, to = way + (dice(n) + dice(n + 1) - 1) * 1.5, far = (0.2 + 2.6 * dice(n + 2) * slows(part, 2.5)) * size, tail = 0.35 * size * (1 - part);
          c.globalAlpha = (1 - part) * Math.min(1, beat * 1.6);
          c.strokeStyle = part < 0.35 ? "#fff0d0" : "#ff9a4a";
          c.lineWidth = 0.07 * size;
          c.beginPath();
          c.moveTo(x + Math.cos(to) * far, y + Math.sin(to) * far);
          c.lineTo(x + Math.cos(to) * (far + tail), y + Math.sin(to) * (far + tail));
          c.stroke();
        }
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

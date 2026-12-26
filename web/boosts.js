// Power-ups: the warm drums that float in space, the sign on each, where the next one is when it is off the screen, and what the ship has of them now, at the top of the screen. The rules are in `live/boosts.blood`.

import { glows } from "./fire.js";
import { el } from "./kit.js";
import { isStill, load } from "./paint.js";
import { DEEP, WIDE } from "./ship.js";

/** In the order of `number_of_lift` there: the word for each, and its sign, as lines in a square of 24 by 24. The first, the second and the last work for a while, and a heal is over at once. */
const LIFTS = [
  { word: "Speed", sign: "M4 5l7 7-7 7M12 5l7 7-7 7" },
  { word: "Damage", sign: "M5 20V10c0-3 1.5-5 3-6 1.5 1 3 3 3 6v10zM13 20V10c0-3 1.5-5 3-6 1.5 1 3 3 3 6v10zM5 16h6M13 16h6" },
  { word: "Repair", sign: "M12 4v16M4 12h16" },
  { word: "Magnet", sign: "M5 4v8a7 7 0 0 0 14 0V4h-4v8a3 3 0 0 1-6 0V4zM5 8h4M15 8h4" },
];
const HEAL = 2;
/** The picture has this many pixels for a unit, and is this large, in units. On a small screen, it is never drawn smaller than so many pixels. */
const DRUM = { picture: load("drum.webp"), size: 13, least: 50 };
/** For how many seconds one blinks before it is gone, from how far away the edge of the screen shows it, and how long a heal is at the top, and the light when we take one, in milliseconds. */
const BLINKS = 8, SHOWS = 420, HEALED = 2200, TAKEN = 550;

/** The numbers of the power-ups, in the order of `put_boosts` in Blood. `lifts` is how much is left of what the ship has, from 1 to 0, in the order of `LIFTS`, and `at` where one is in space. */
export function readBoosts(next) {
  const [speed, damage, magnet] = [next(), next(), next()];
  return {
    lifts: [speed, damage, 0, magnet],
    boosts: Array.from({ length: next() }, () => ({ id: next(), kind: next(), x: next(), y: next(), vx: next(), vy: next(), left: next(), at: { x: next(), y: next() } })),
  };
}

/** For the map. */
export const boostMarks = ({ boosts }) => boosts.map(({ at, kind }) => ({ ...at, name: LIFTS[kind].word, color: "#ffb070", size: 6, isUrgent: false }));

/** `ontake` is called when the ship gets one. */
export function boosts(view, main, { ontake }) {
  const { c } = view, shapes = LIFTS.map(({ sign }) => new Path2D(sign));
  const chips = LIFTS.map(({ word, sign }) => {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"), path = document.createElementNS("http://www.w3.org/2000/svg", "path"), left = el("i", {}), box = el("li", { class: "gone" }, svg, el("span", {}, word), left);
    svg.setAttribute("viewBox", "0 0 24 24");
    path.setAttribute("d", sign);
    svg.append(path);
    return { box, left };
  });
  main.querySelector(".top").append(el("ul", { class: "lifts", role: "status" }, ...chips.map(({ box }) => box)));
  /** When the hull was patched last, and the light where we took one. */
  let healedAt = -Infinity, taken = [];

  function drawSign(kind, size, color, thick = 2.4) {
    c.save();
    c.scale(size / 24, size / 24);
    c.translate(-12, -12);
    c.strokeStyle = color;
    c.lineWidth = thick;
    c.lineCap = c.lineJoin = "round";
    c.stroke(shapes[kind]);
    c.restore();
  }

  return {
    /** Finds out what we took since the last frame. */
    notice(old, space, now) {
      for (const one of old.boosts) {
        // One that nobody took was at its end, and one that somebody took was at the hull.
        if (space.boosts.some(({ id }) => id === one.id) || one.left <= 1 || Math.abs(one.x - WIDE / 2) > 80 || Math.abs(one.y - DEEP / 2) > 60) continue;
        if (one.kind === HEAL) healedAt = now;
        taken.push({ x: one.x, y: one.y, at: now });
        ontake(one);
      }
    },
    /** What the ship has now. Call it for every frame. */
    update({ lifts, over }, now) {
      const heals = Math.max(0, 1 - (now - healedAt) / HEALED);
      chips.forEach(({ box, left }, kind) => {
        const part = over ? 0 : kind === HEAL ? heals : lifts[kind];
        box.classList.toggle("gone", !(part > 0));
        if (part > 0) left.style.width = `${part * 100}%`;
      });
    },
    /** All that float around, on our deck. */
    draw({ boosts, lifts, over }, now) {
      const still = isStill(), size = Math.max(DRUM.size, DRUM.least / view.scale);
      for (const { id, kind, x, y, left } of boosts) {
        const [px, py] = view.onScreen(x, y), far = size * view.scale * 2;
        if (px < -far || py < -far || px > view.width + far || py > view.height + far || !DRUM.picture.naturalWidth) continue;
        const beat = still ? 0.5 : 0.5 + 0.5 * Math.sin(now / 380 + id), isFaint = left < BLINKS && now % 500 > 300;
        c.save();
        c.translate(x, y);
        c.globalAlpha = (isFaint ? 0.2 : 0.5) + 0.25 * beat;
        c.drawImage(glows.yellow, -size * 1.25, -size * 1.25, size * 2.5, size * 2.5);
        c.globalAlpha = isFaint ? 0.4 : 1;
        c.save();
        c.rotate(still ? id : now / 2600 + id);
        c.drawImage(DRUM.picture, -size / 2, -size / 2, size, size);
        c.restore();
        // Its sign stays upright, however the ship leans.
        c.rotate(-view.lean);
        drawSign(kind, size * 0.46, "#fff3dc", 2.9);
        // A ring in bone, as around everything that is there to be used
        c.lineWidth = 1.6 / view.scale;
        c.strokeStyle = "#eadccb";
        c.globalAlpha *= 0.9 - 0.5 * beat;
        c.beginPath();
        c.arc(0, 0, size * (0.58 + 0.12 * beat), 0, 7);
        c.stroke();
        c.restore();
      }
      // The magnet: rings that close in on the ship from all around
      if (lifts[3] > 0 && !over && !still) for (const k of [0, 1, 2]) {
        const part = (now / 1100 + k / 3) % 1;
        c.globalAlpha = 0.2 * Math.sin(part * Math.PI) * Math.min(1, lifts[3] * 6);
        c.strokeStyle = "#ffb070";
        c.lineWidth = 0.6;
        c.beginPath();
        c.arc(WIDE / 2, DEEP / 2, 160 - 118 * part, 0, 7);
        c.stroke();
      }
      taken = taken.filter(({ at }) => now - at < TAKEN);
      for (const { x, y, at } of taken) {
        // It bursts open, and the light runs into the hull.
        const part = (now - at) / TAKEN, to = 1 - (1 - part) ** 2, reach = 9 + 34 * to, tx = x + (WIDE / 2 - x) * to * 0.6, ty = y + (DEEP / 2 - y) * to * 0.6;
        c.globalAlpha = (1 - part) * 0.9;
        c.drawImage(glows.white, tx - reach, ty - reach, reach * 2, reach * 2);
        c.strokeStyle = "#ffe2b8";
        c.lineWidth = 1.6 * (1 - part) + 0.2;
        c.beginPath();
        c.arc(tx, ty, reach * 0.8, 0, 7);
        c.stroke();
      }
      c.globalAlpha = 1;
    },
    /** At the helm: at the edge of the screen, on the side of each one that is near but not to be seen. */
    drawEdges({ boosts }, now) {
      c.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
      const [mx, my] = [view.width / 2, view.height / 2];
      for (const { x, y, kind, left } of boosts) {
        const [px, py] = view.onScreen(x, y);
        if (px > 0 && py > 0 && px < view.width && py < view.height || Math.hypot(x - WIDE / 2, y - DEEP / 2) > SHOWS || left < BLINKS && now % 500 > 300) continue;
        const way = Math.atan2(py - my, px - mx), far = Math.min((mx - 34) / Math.max(0.001, Math.abs(Math.cos(way))), (my - 34) / Math.max(0.001, Math.abs(Math.sin(way))));
        c.save();
        c.translate(mx + Math.cos(way) * far, my + Math.sin(way) * far);
        c.fillStyle = "#0b0c0fd8";
        c.strokeStyle = "#ffb070";
        c.lineWidth = 2;
        c.beginPath();
        c.arc(0, 0, 16, 0, 7);
        c.fill();
        c.stroke();
        drawSign(kind, 17, "#fff3dc", 2.6);
        c.rotate(way);
        c.fillStyle = "#ffb070";
        c.beginPath();
        for (const [dx, dy] of [[27, 0], [18, -8], [18, 8]]) c.lineTo(dx, dy);
        c.fill();
        c.restore();
      }
    },
  };
}

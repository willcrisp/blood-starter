// Relics: what the guards of places leave out in space, which one our ship has, and what that looks like. The rules are in `live/relics.blood`.

import { bake, glows, noise, smooth } from "./fire.js";
import { el } from "./kit.js";
import { isStill, load } from "./paint.js";
import { saws } from "./saws.js";
import { DEEP, WIDE } from "./ship.js";
import { VIOLET, gapTo } from "./storm.js";

/** In the order of their numbers there, which begin at 1. `line` is all that anyone is ever told about one. */
const RELICS = [
  { name: "Burning trail", line: "The engines leave fire behind the ship" },
  { name: "Living foam", line: "One more shield, charged by foam on fires" },
  { name: "Mirror plates", line: "Shells that hit us fly back" },
  { name: "Saw ring", line: "Spin the ship to cut what is near" },
  { name: "Scrap gun", line: "Scrap we pick up is shot at the swarm" },
  { name: "Storm glass", line: "In the storm, our guns do twice as much" },
].map((one, i) => ({ ...one, src: `relic-${i + 1}.webp`, picture: load(`relic-${i + 1}.webp`) }));
const SAW = 4, STORM_GLASS = 6;
/** How large one is out there, in units, from how far away one can read what it is, and from how far an arrow at the edge of the screen points at it. */
const SIZE = 13, READ = 150, POINTED = 600;
/** So long, in milliseconds, what the ship has just found is said. */
const SAID = 5500;

/** Warm light only, from the trail's dull edge to its white-hot core: `#ff4a26` to `#ffe2b8`, and white beyond it. There is no blue in this fire. */
const WARM = { ember: [1, 74 / 255, 38 / 255], yellow: [1, 150 / 255, 66 / 255], hot: [1, 226 / 255, 184 / 255], white: [1, 0.97, 0.89] };
const mixWarm = (from, to, part) => from.map((value, i) => value + (to[i] - value) * (part < 0 ? 0 : part > 1 ? 1 : part));

/** A strip of flame, baked from noise, to lay along the whole ribbon once: x runs from the dying end to the newest, and y across. Its lobes and torn edges are ember, its middle warmer. */
const RIBBON = bake(256, 48, (x, y) => {
  const across = Math.abs((y - 0.5) * 2), ends = smooth(0, 0.03, x) * smooth(0, 0.03, 1 - x);
  const lobe = (noise(x * 5.5, 0.4, 41) - 0.5) * 0.62 + (noise(x * 10, 0.1, 42) - 0.5) * 0.3;
  const torn = (noise(x * 19, y * 3.5, 43) - 0.5) * 0.34 + (noise(x * 37, y * 7, 45) - 0.5) * 0.16;
  const body = smooth(0, 0.26, 0.68 + lobe - across + torn * 0.5);
  const streak = noise(x * 7, y * 12, 44) * 0.65 + noise(x * 15, y * 8, 47) * 0.35;
  const warm = smooth(0.15, 0.95, (1 - across) * (0.65 + 0.55 * streak));
  const color = mixWarm(mixWarm(WARM.ember, WARM.yellow, warm), WARM.hot, warm * 0.16);
  return [...color, body * smooth(0, 0.1, 1 - across) * ends * (0.25 + 0.75 * smooth(0.2, 0.85, streak)) * 0.96];
});
/** The white-hot streak inside the ribbon, narrower than it and nearly `#ffe2b8`. */
const CORE = bake(128, 24, (x, y) => {
  const ends = smooth(0, 0.03, x) * smooth(0, 0.03, 1 - x), wobble = (noise(x * 4.5, 0.1, 51) - 0.5) * 0.55;
  const torn = (noise(x * 12, 0.4, 52) - 0.5) * 0.32 + (noise(x * 25, y * 4, 53) - 0.5) * 0.16;
  const body = smooth(0, 0.3, 0.7 - Math.abs((y - 0.5) * 2 - wobble) + torn * 0.6);
  const streak = noise(x * 8, y * 11, 54) * 0.6 + noise(x * 17, y * 7, 55) * 0.4;
  const color = mixWarm(WARM.hot, WARM.white, smooth(0.3, 0.95, body * (0.55 + 0.5 * streak)));
  return [...color, body * ends * (0.12 + 0.88 * smooth(0.25, 0.85, streak))];
});
/** A tongue of fire streaming back from the trail: hot where it leaves the ribbon, ember at its tip. */
const LICK = bake(48, 24, (x, y) => {
  const v = (y - 0.5) * 2, wide = 0.82 * Math.sqrt(Math.min(1, x * 5)) * (1 - x) ** 0.55;
  const torn = (noise(x * 4.5, y * 3.5, 61) - 0.5) * 0.34 + (noise(x * 10, y * 7, 62) - 0.5) * 0.16;
  const bent = v + (noise(x * 3, 0.2, 63) - 0.5) * 0.35;
  const body = smooth(0, 0.3, wide - Math.abs(bent) + torn) * smooth(0, 0.07, x);
  const heat = (1 - x) * (0.75 + 0.4 * noise(x * 5.5, y * 3.5, 64));
  const color = mixWarm(mixWarm(WARM.ember, WARM.yellow, smooth(0.2, 0.75, heat)), WARM.hot, smooth(0.7, 1, heat) * 0.5);
  return [...color, body * (0.5 + 0.4 * noise(x * 4, y * 4, 65))];
});

/** What `put_relics` in Blood says: which one we have, or 0, whether its saws turn, those in space, with `at` for where that is, and the flames behind us, with how much is `left` of each, from 1 to 0. */
export const readRelics = (next) => ({
  relic: next(), isSawing: next() === 1,
  relics: Array.from({ length: next() }, () => ({ what: next(), x: next(), y: next(), vx: next(), vy: next(), at: { x: next(), y: next() }, isShut: next() === 1 })),
  trails: Array.from({ length: next() }, () => ({ x: next(), y: next(), vx: next(), vy: next(), left: next() })),
});

export const relicMarks = ({ relics }) => relics.map(({ what, at }) => ({ ...at, name: RELICS[what - 1].name, color: "#ffb070", size: 6, isUrgent: false }));

/** All around the hull and a bit away from it, as `[x, y]`, for the light of the storm glass. */
const RIM = (() => {
  const off = 4.5, corners = [[-33, -20], [12, -20], [12, -14], [80, -14], [103, -4], [103, 4], [80, 14], [12, 14], [12, 20], [-33, 20]].map(([x, y]) => [x + (x < 0 ? -off : x > 100 ? off : 0), DEEP / 2 + y + Math.sign(y) * off]);
  const all = [], step = 3.6;
  let left = 0;
  corners.forEach(([x, y], i) => {
    const [toX, toY] = corners[(i + 1) % corners.length], long = Math.hypot(toX - x, toY - y);
    for (; left < long; left += step) all.push([x + ((toX - x) * left) / long, y + ((toY - y) * left) / long]);
    left -= long;
  });
  return all;
})();

export function relics(view, main, { drawRing, onfound }) {
  const { c } = view, icon = el("img", { class: "relic gone", alt: "" }), picture = el("img", { alt: "" }), name = el("b", {}), line = el("span", {}), news = el("section", { class: "found gone", role: "status" }, picture, el("p", {}, name, line));
  main.querySelector(".top .level").append(icon);
  main.querySelector(".top").append(news);
  const drawSaws = saws(view);
  let had = null, saidAt = -Infinity;
  return {
    /** The one that we have, at the top of the screen. Call it for every frame. */
    update({ relic, over }, now, isMapOpen) {
      if (relic !== had) {
        const one = RELICS[relic - 1];
        icon.classList.toggle("gone", !one);
        if (one) {
          icon.src = picture.src = one.src;
          icon.alt = icon.title = `${one.name}: ${one.line}`;
          [name.textContent, line.textContent] = [one.name, one.line];
          // Whoever comes back or comes later only sees that it is there.
          if (had !== null) {
            saidAt = now;
            onfound();
          }
        }
        had = relic;
      }
      news.classList.toggle("gone", now - saidAt > SAID || over > 0 || !relic || isMapOpen);
    },

    /** The flames that the engines left, under everything else. In the ship's own units, as the hull and its fires are. */
    drawTrail({ trails }, now) {
      if (!trails.length) return;
      view.aboard();
      const still = isStill(), time = still ? 0 : now, ordered = trails.length > 1 ? [...trails].sort((a, b) => a.left - b.left) : trails;
      // Round the corners between embers into a smooth ribbon, as a flame bends rather than breaks. Up to 60 embers become no more than about 60 strips.
      const spine = [], count = ordered.length;
      if (count > 2) {
        const steps = Math.max(1, Math.min(3, Math.floor(60 / (count - 1))));
        const blend = (a, b, part) => ({ x: a.x + (b.x - a.x) * part, y: a.y + (b.y - a.y) * part, vx: a.vx + (b.vx - a.vx) * part, vy: a.vy + (b.vy - a.vy) * part, left: a.left + (b.left - a.left) * part });
        spine.push(ordered[0], blend(ordered[0], ordered[1], 0.5));
        for (let i = 1; i < count - 1; i++) {
          const from = blend(ordered[i - 1], ordered[i], 0.5), to = blend(ordered[i], ordered[i + 1], 0.5), ctrl = ordered[i];
          for (let k = 1; k <= steps; k++) {
            const t = k / steps, u = 1 - t;
            spine.push({
              x: u * u * from.x + 2 * u * t * ctrl.x + t * t * to.x, y: u * u * from.y + 2 * u * t * ctrl.y + t * t * to.y,
              vx: from.vx + (to.vx - from.vx) * t, vy: from.vy + (to.vy - from.vy) * t, left: from.left + (to.left - from.left) * t,
            });
          }
        }
        spine.push(ordered.at(-1));
      } else spine.push(...ordered);
      // Whether each flame is near enough to the screen to matter.
      const screen = spine.map(({ x, y }) => view.onScreen(x, y));
      const on = screen.map(([px, py]) => px > -150 && py > -150 && px < view.width + 150 && py < view.height + 150);
      if (!on.some(Boolean)) return;
      /** Half the width of the ribbon at one flame: a fresh one is broad, and one near going out is a thin wisp. */
      const halfAt = ({ left }, i) => {
        const heat = Math.max(0, Math.min(1, left));
        const flick = still ? 1 : 1 + 0.07 * Math.sin(time / 115 + i * 1.7 + heat * 6) + 0.04 * Math.sin(time / 43 - i * 2.1);
        const shiver = 1 + 0.18 * (noise(heat * 5.5, 0.3, 71) - 0.5) * 2 + 0.08 * (noise(heat * 13, 0.8, 76) - 0.5) * 2;
        return 2.1 * (0.12 + 0.88 * heat ** 0.62) * flick * shiver;
      };
      /** How strong it is: nearly gone at 0, full and flickering subtly at 1. */
      const strongAt = ({ left }) => {
        const heat = Math.max(0, Math.min(1, left)), flick = still ? 1 : 0.93 + 0.07 * Math.sin(time / 83 + heat * 17);
        return smooth(0.015, 0.5, heat) * (0.32 + 0.68 * heat ** 0.5) * flick;
      };
      c.save();
      c.globalCompositeOperation = "lighter";
      // The warm light around the whole ribbon, and a soft spot of it at each ember.
      if (spine.length > 1) {
        const first = spine[0], last = spine.at(-1), light = c.createLinearGradient(first.x, first.y, last.x, last.y);
        light.addColorStop(0, "#ff4a2600");
        light.addColorStop(0.45, "#ff4a2630");
        light.addColorStop(0.82, "#ff8a3a48");
        light.addColorStop(1, "#ffe2b84a");
        c.globalAlpha = still ? 0.85 : 0.85 + 0.1 * Math.sin(time / 130);
        c.strokeStyle = light;
        c.lineCap = c.lineJoin = "round";
        c.lineWidth = 3.6;
        c.beginPath();
        spine.forEach(({ x, y }, i) => c[i ? "lineTo" : "moveTo"](x, y));
        c.stroke();
      }
      for (let i = 0; i < spine.length; i++) {
        if (i % 2 && i !== spine.length - 1) continue;
        if (!on[i]) continue;
        const p = spine[i], half = halfAt(p, i), strong = strongAt(p);
        if (strong <= 0.012) continue;
        const reach = half * (2.4 + 0.4 * (still ? 0 : Math.sin(time / 130 + i * 1.9)));
        c.globalAlpha = Math.min(1, strong * 0.27);
        c.drawImage(glows.ember, p.x - reach, p.y - reach, reach * 2, reach * 2);
        if (p.left > 0.62) {
          c.globalAlpha = Math.min(1, strong * 0.13);
          const hot = half * 1.15;
          c.drawImage(glows.yellow, p.x - hot, p.y - hot, hot * 2, hot * 2);
        }
      }
      // The ribbon itself, from the dying end to the newest, each strip one piece of the same baked flame, with a white-hot core where it still burns hot.
      const spans = [], cuts = [0];
      for (let i = 0; i + 1 < spine.length; i++) {
        const long = Math.hypot(spine[i + 1].x - spine[i].x, spine[i + 1].y - spine[i].y);
        spans.push(long);
        cuts.push(cuts.at(-1) + long);
      }
      const total = cuts.at(-1), body = { start: 0, used: RIBBON.width }, core = { start: 0, used: CORE.width };
      if (total > 0.02) {
        body.used = Math.min(RIBBON.width, total * 2.4); body.start = (RIBBON.width - body.used) / 2;
        core.used = Math.min(CORE.width, total * 2.1); core.start = (CORE.width - core.used) / 2;
      }
      for (let i = 0; i + 1 < spine.length; i++) {
        const a = spine[i], b = spine[i + 1], long = spans[i];
        if (long < 0.02 || total < 0.02) continue;
        // A long strip that crosses the screen stays, even when both its ends are off it.
        const [ax, ay] = screen[i], [bx, by] = screen[i + 1];
        if ((ax < -150 && bx < -150) || (ax > view.width + 150 && bx > view.width + 150) || (ay < -150 && by < -150) || (ay > view.height + 150 && by > view.height + 150)) continue;
        const half = (halfAt(a, i) + halfAt(b, i + 1)) * 0.5, strong = (strongAt(a) + strongAt(b)) * 0.5;
        if (strong <= 0.012 || half <= 0.03) continue;
        const dx = b.x - a.x, dy = b.y - a.y, from = cuts[i] / total, part = long / total;
        c.save();
        c.translate(a.x, a.y);
        c.rotate(Math.atan2(dy, dx));
        c.globalAlpha = Math.min(1, strong * 0.92);
        c.drawImage(RIBBON, body.start + from * body.used, 0, Math.max(0.01, part * body.used), RIBBON.height, 0, -half, long + 0.01, half * 2);
        if (Math.max(a.left, b.left) > 0.48) {
          const heat = smooth(0.48, 1, (a.left + b.left) * 0.5), halfCore = half * 0.32;
          if (heat > 0.02) {
            c.globalAlpha = Math.min(1, strong * heat * 0.9);
            c.drawImage(CORE, core.start + from * core.used, 0, Math.max(0.01, part * core.used), CORE.height, 0, -halfCore, long + 0.01, halfCore * 2);
          }
        }
        c.restore();
      }
      // A lone flame, or one that has not moved, is a short tongue of the same fire.
      if (spine.length === 1 || total < 0.02) {
        const p = spine[spine.length === 1 ? 0 : Math.floor(spine.length / 2)], half = halfAt(p, 0), strong = strongAt(p);
        if (strong > 0.012) {
          const way = Math.hypot(p.vx, p.vy) > 0.01 ? Math.atan2(p.vy, p.vx) : Math.PI / 2;
          c.save();
          c.translate(p.x, p.y);
          c.rotate(way);
          c.globalAlpha = Math.min(1, strong * 0.9);
          c.drawImage(RIBBON, RIBBON.width * 0.35, 0, RIBBON.width * 0.3, RIBBON.height, -half * 1.6, -half, half * 3.2, half * 2);
          c.globalAlpha = Math.min(1, strong * 0.85);
          c.drawImage(CORE, CORE.width * 0.35, 0, CORE.width * 0.3, CORE.height, -half * 1.1, -half * 0.46, half * 2.2, half * 0.92);
          c.restore();
        }
      }
      // Tongues streaming back from the embers along `vx, vy`, which is how the trail goes by the ship.
      for (let i = 0; i < spine.length; i += 2) {
        if (!on[i]) continue;
        const p = spine[i], heat = Math.max(0, Math.min(1, p.left)), strong = strongAt(p);
        if (strong <= 0.025) continue;
        const speed = Math.hypot(p.vx, p.vy), half = halfAt(p, i);
        const older = spine[Math.max(0, i - 1)], newer = spine[Math.min(spine.length - 1, i + 1)];
        const way = speed > 0.01 ? Math.atan2(p.vy, p.vx) : Math.atan2(older.y - newer.y, older.x - newer.x);
        const side = (noise(heat * 5.3, 0.7, 72) - 0.5) * 1.6, off = half * side * 0.42;
        const ox = p.x - Math.sin(way) * off, oy = p.y + Math.cos(way) * off;
        const long = half * (1.8 + 1.4 * noise(heat * 9.1, 0.2, 73)) * (still ? 1 : 1 + 0.08 * Math.sin(time / 97 + heat * 21));
        const wiggle = (noise(heat * 6.7, 0.4, 74) - 0.5) * 0.55 + (still ? 0 : 0.1 * Math.sin(time / 170 + heat * 27));
        c.save();
        c.translate(ox, oy);
        c.rotate(way + wiggle);
        c.globalAlpha = Math.min(1, strong * (0.34 + 0.18 * noise(heat * 4.1, 0.6, 75)));
        c.drawImage(LICK, 0, -long * 0.28, long, long * 0.56);
        c.restore();
      }
      c.restore();
    },

    /** What the one that we have does around the hull: saws while the ship spins, and a light in the storm. */
    drawAround({ relic, isSawing, swarm, storm, over }, ship, now, seconds) {
      if (relic === SAW) drawSaws({ isSawing, swarm }, now, seconds);
      if (relic === STORM_GLASS && !over && gapTo(storm, ship) < 0) {
        const beat = isStill() ? 0 : 0.12 * Math.sin(now / 260);
        c.save();
        c.globalCompositeOperation = "lighter";
        c.lineJoin = "round";
        c.beginPath();
        RIM.forEach(([x, y], i) => c[i ? "lineTo" : "moveTo"](x, y));
        c.closePath();
        for (const [wide, alpha] of [[4.5, 0.1], [2, 0.18], [0.35, 0.7]]) {
          c.strokeStyle = wide < 1 ? "#f0d6ff" : `rgb(${VIOLET})`;
          c.globalAlpha = alpha * (0.85 + beat);
          c.lineWidth = Math.max(wide, 1 / view.scale);
          c.stroke();
        }
        c.restore();
      }
    },

    /** Those that lie in space. */
    draw({ relics }, now) {
      for (const { what, x, y, isShut } of relics) {
        const [px, py] = view.onScreen(x, y), { picture } = RELICS[what - 1], beat = isStill() ? 0 : Math.sin(now / 500 + what);
        if (px < -80 || py < -80 || px > view.width + 80 || py > view.height + 80 || !picture.naturalWidth) continue;
        c.save();
        c.translate(x, y);
        c.globalAlpha = isShut ? 0.15 : 0.6 + 0.15 * beat;
        c.drawImage(glows.yellow, -SIZE, -SIZE, SIZE * 2, SIZE * 2);
        c.globalAlpha = isShut ? 0.6 : 1;
        c.save();
        c.rotate(isStill() ? 0 : now / 4000);
        c.imageSmoothingQuality = "high";
        c.drawImage(picture, -SIZE / 2, -SIZE / 2, SIZE, SIZE);
        c.restore();
        c.scale(5, 5);
        drawRing(0, 0, (SIZE * 0.62 + 0.4 * beat) / 5, !isShut, !isShut);
        c.restore();
      }
      c.globalAlpha = 1;
    },

    /** For whoever sees the ship from outside: what each one does, once we are near, and where it is when it is off the screen. */
    drawWords({ relics }) {
      c.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
      c.textAlign = "center";
      c.textBaseline = "middle";
      for (const { what, x, y, isShut } of relics) {
        const [px, py] = view.onScreen(x, y), far = Math.hypot(x - WIDE / 2, y - DEEP / 2), { name, line, picture } = RELICS[what - 1];
        if (px > 0 && py > 0 && px < view.width && py < view.height) {
          if (far > READ || isShut) continue;
          c.shadowColor = "#000";
          c.shadowBlur = 6;
          c.font = "17px Anton, sans-serif";
          const below = py + SIZE * 0.62 * view.scale + 16, wide = Math.min(view.width / 2 - 8, 170), mid = Math.max(wide, Math.min(view.width - wide, px));
          c.fillStyle = "#eadccb";
          c.fillText(name.toUpperCase(), mid, below);
          c.font = '600 13px "IBM Plex Mono", monospace';
          c.fillStyle = "#f2f2f2";
          c.fillText(line, mid, below + 19);
          c.shadowBlur = 0;
        } else if (far < POINTED) {
          const [mx, my] = [view.width / 2, view.height / 2], way = Math.atan2(py - my, px - mx), out = Math.min((mx - 34) / Math.max(0.001, Math.abs(Math.cos(way))), (my - 62) / Math.max(0.001, Math.abs(Math.sin(way))));
          c.save();
          c.translate(mx + Math.cos(way) * out, my + Math.sin(way) * out);
          if (picture.naturalWidth) c.drawImage(picture, -16, -16, 32, 32);
          c.rotate(way);
          c.fillStyle = "#eadccb";
          c.beginPath();
          for (const [dx, dy] of [[28, 0], [19, -7], [19, 7]]) c.lineTo(dx, dy);
          c.fill();
          c.restore();
        }
      }
    },
  };
}

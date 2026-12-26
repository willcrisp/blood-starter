// Relics: what the guards of places leave out in space, which one our ship has, and what that looks like. The rules are in `live/relics.blood`.

import { glows } from "./fire.js";
import { el } from "./kit.js";
import { isStill, load } from "./paint.js";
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
const STORM_GLASS = 6;
/** How large one is out there, in units, from how far away one can read what it is, and from how far an arrow at the edge of the screen points at it. */
const SIZE = 13, READ = 150, POINTED = 600;
/** So long, in milliseconds, what the ship has just found is said. */
const SAID = 5500;

/** What `put_relics` in Blood says: which one we have, or 0, whether its saws turn, those in space, with `at` for where that is, and the flames behind us, with how much is `left` of each, from 1 to 0. */
export const readRelics = (next) => ({
  relic: next(), isSawing: next() === 1,
  relics: Array.from({ length: next() }, () => ({ what: next(), x: next(), y: next(), vx: next(), vy: next(), at: { x: next(), y: next() }, isShut: next() === 1 })),
  trails: Array.from({ length: next() }, () => ({ x: next(), y: next(), vx: next(), vy: next(), left: next() })),
});

export const relicMarks = ({ relics }) => relics.map(({ what, at }) => ({ ...at, name: RELICS[what - 1].name, color: "#ffb070", size: 6, isUrgent: false }));

/** All around the hull and a bit away from it, as `[x, y, way out]`, so far apart that a tooth fits. */
const RIM = (() => {
  const off = 4.5, corners = [[-33, -20], [12, -20], [12, -14], [80, -14], [103, -4], [103, 4], [80, 14], [12, 14], [12, 20], [-33, 20]].map(([x, y]) => [x + (x < 0 ? -off : x > 100 ? off : 0), DEEP / 2 + y + Math.sign(y) * off]);
  const all = [], step = 3.6;
  let left = 0;
  corners.forEach(([x, y], i) => {
    const [toX, toY] = corners[(i + 1) % corners.length], long = Math.hypot(toX - x, toY - y);
    for (; left < long; left += step) all.push([x + ((toX - x) * left) / long, y + ((toY - y) * left) / long, Math.atan2(toY - y, toX - x) - Math.PI / 2]);
    left -= long;
  });
  return all;
})();

export function relics(view, main, { drawRing, onfound }) {
  const { c } = view, icon = el("img", { class: "relic gone", alt: "" }), picture = el("img", { alt: "" }), name = el("b", {}), line = el("span", {}), news = el("section", { class: "found gone", role: "status" }, picture, el("p", {}, name, line));
  main.querySelector(".top .level").append(icon);
  main.querySelector(".top").append(news);
  let had = null, saidAt = -Infinity, saws = 0, turned = 0;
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

    /** The flames that the engines left, under everything else. */
    drawTrail({ trails }, now) {
      if (!trails.length) return;
      c.save();
      c.globalCompositeOperation = "lighter";
      trails.forEach(({ x, y, left }, i) => {
        const [px, py] = view.onScreen(x, y);
        if (px < -90 || py < -90 || px > view.width + 90 || py > view.height + 90) return;
        const beat = isStill() ? 0 : Math.sin(now / 90 + i * 2.3), reach = (10 + 6 * (1 - left)) * (1 + 0.07 * beat), strong = Math.min(1, left * 2.2);
        for (const [glow, part, alpha] of [["ember", 1.5, 0.75], ["yellow", 0.95, 0.5], ["white", 0.4, 0.6 * left]]) {
          c.globalAlpha = strong * alpha;
          c.drawImage(glows[glow], x - reach * part, y - reach * part + beat * 0.5, reach * part * 2, reach * part * 2);
        }
      });
      c.restore();
    },

    /** What the one that we have does around the hull: saws while the ship spins, and a light in the storm. */
    drawAround({ relic, isSawing, storm, over }, ship, now, seconds) {
      saws += ((isSawing ? 1 : 0) - saws) * (1 - Math.exp(-seconds * 9));
      if (saws > 0.02) {
        if (!isStill()) turned = (turned + seconds * 9) % 1;
        c.save();
        c.globalAlpha = saws;
        c.lineJoin = "round";
        c.beginPath();
        RIM.forEach(([x, y], i) => c[i ? "lineTo" : "moveTo"](x, y));
        c.closePath();
        c.strokeStyle = "#ff6a2c50";
        c.lineWidth = 3.4;
        c.stroke();
        c.strokeStyle = "#8b929c";
        c.lineWidth = Math.max(0.7, 1.2 / view.scale);
        c.stroke();
        c.fillStyle = "#dfe6ec";
        c.beginPath();
        RIM.forEach(([x, y, way], i) => {
          // Each goes on to where the next one is, and leans that way.
          const [toX, toY] = RIM[(i + 1) % RIM.length], at = [x + (toX - x) * turned, y + (toY - y) * turned], out = 3.2 * saws, [cos, sin] = [Math.cos(way), Math.sin(way)];
          c.moveTo(at[0] + sin * 1.5, at[1] - cos * 1.5);
          c.lineTo(at[0] + cos * out - sin * 1.6, at[1] + sin * out + cos * 1.6);
          c.lineTo(at[0] - sin * 0.9, at[1] + cos * 0.9);
        });
        c.fill();
        c.restore();
      }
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

// The map, which everyone can open wherever they are, with M or the button for it. It covers the screen while it is open: the storm around everything, our ship, and what is out there.
//
// Whatever has a place in space can be on it. A file that knows such things gives marks for them, `{ x, y, name, color, size, isUrgent }`, and `hold.js` puts them together (`marksOf` there).
// Whoever steers also has a small one in the corner, all the time (`drawSmall`). It shows less than the large one, and never more.
// What the ship's radar hasn't reached yet is mist, and a mark with `isHidden` is only a dim warmth somewhere near where it is. What the radar knows is in `live/radar.blood`, so everyone's map is the same.

import { drawTarget } from "./helm.js";
import { isStill } from "./paint.js";
import { VIOLET } from "./storm.js";

/** How far the map goes from the middle, in units of space, and how much further than that the storm is painted. */
const FAR = 4788;
/** `RADAR` in live/radar.blood. */
const RADAR = 1000;
/** How far from the truth a warmth seems to be at most, in units of space, and how much of that is left for each unit until the radar has it. */
const VAGUE = 390, CLEARING = 0.35;
/** So many milliseconds the radar takes to go round, and the ring around something new to fade. */
const ROUND = 7000, NEWS = 2600;
/** When the storm begins to close in, in seconds: `END` in live/storm.blood. */
const CLOSES = 1800;
/** The small map: how far it goes from the ship, in units of space, how large it is at most, and how far it is from the top, below the button for the map, and from the side. */
const AROUND = 2400, LARGEST = 168, TOP = 64, EDGE = 12;
const PALE = "191 233 255";

function diceOf(seed) {
  let n = (Math.abs(Math.round(seed)) % 2147483646) + 1;
  return () => (n = (n * 16807) % 2147483647) / 2147483647;
}

/** Soft noise from 0 to 1 for a square, always the same for the same dice. */
function noise(dice, wide, first) {
  const out = new Float32Array(wide * wide), ease = (t) => t * t * (3 - 2 * t);
  for (let cell = first, much = 0.5; cell >= 2; cell /= 2, much /= 2) {
    const across = Math.ceil(wide / cell) + 2, grid = Float32Array.from({ length: across * across }, dice);
    for (let y = 0; y < wide; y++) for (let x = 0; x < wide; x++) {
      const gx = Math.floor(x / cell), gy = Math.floor(y / cell), tx = ease(x / cell - gx), ty = ease(y / cell - gy), i = gy * across + gx;
      out[y * wide + x] += much * ((grid[i] * (1 - tx) + grid[i + 1] * tx) * (1 - ty) + (grid[i + across] * (1 - tx) + grid[i + across + 1] * tx) * ty);
    }
  }
  return out;
}

const sheet = (size) => Object.assign(document.createElement("canvas"), { width: Math.max(1, Math.round(size)), height: Math.max(1, Math.round(size)) });

/** Space twice, `size` pixels large: `dark`, as it is for who knows nothing about it, and `clear`, as the radar leaves it. */
function paintSpace(size) {
  const dice = diceOf(77), n = 240, murk = noise(dice, n, n / 6), dust = noise(dice, n, n / 5), veil = noise(dice, n, n / 6), rust = noise(dice, n, n / 4);
  const cloud = (colorOf) => {
    const small = sheet(n), to = small.getContext("2d"), data = to.createImageData(n, n), large = sheet(size), on = large.getContext("2d");
    for (let i = 0; i < n * n; i++) data.data.set(colorOf(i), i * 4);
    to.putImageData(data, 0, 0);
    on.imageSmoothingQuality = "high";
    on.drawImage(small, 0, 0, size, size);
    return large;
  };
  const stars = (canvas, count, bright) => {
    const to = canvas.getContext("2d");
    for (let i = 0; i < count; i++) {
      const light = (0.2 + dice() * 0.8) * bright, large = (0.3 + dice() ** 12 * 1.5) * Math.max(1, size / 900);
      to.fillStyle = dice() < 0.2 ? `rgb(255 217 160 / ${light})` : `rgb(214 230 245 / ${light})`;
      to.beginPath();
      to.arc(dice() * size, dice() * size, large, 0, 7);
      to.fill();
    }
    return canvas;
  };
  return {
    dark: stars(cloud((i) => { const m = Math.max(0, murk[i] - 0.22); return [14 + m * 62, 16 + m * 70, 21 + m * 84, 255]; }), 90, 0.2),
    // Thin threads run through it, where the noise is just in the middle.
    clear: stars(cloud((i) => {
      const thread = Math.max(0, 1 - Math.abs(veil[i] - 0.48) * 9) ** 2, d = Math.max(0, dust[i] - 0.36) * (0.5 + thread), r = Math.max(0, rust[i] - 0.5) * (0.4 + thread);
      return [4 + d * 60 + r * 110, 6 + d * 95 + r * 52, 11 + d * 130 + r * 32, 255];
    }), 1100, 0.9),
  };
}

/** A soft round spot, which uncovers what the radar reaches. */
function paintSpot(reach) {
  const canvas = sheet(reach * 2), to = canvas.getContext("2d"), soft = to.createRadialGradient(reach, reach, reach * 0.8, reach, reach, reach);
  for (let k = 0; k <= 8; k++) soft.addColorStop(k / 8, `rgb(0 0 0 / ${0.5 + 0.5 * Math.cos((k / 8) * Math.PI)})`);
  to.fillStyle = soft;
  to.fillRect(0, 0, reach * 2, reach * 2);
  return canvas;
}

export function map(view, { onPage, drawPanel, say }) {
  const { c } = view;
  /** When the map first showed a name, for the ring around what is new. */
  const news = new Map();
  let isFirst = true;

  /** Space with what the radar has seen of it, `size` pixels large. It is only put together again when there is more of it. Each map has one of its own. */
  const grounds = () => {
    let painted = null, seenFor = "";
    return (ship, trail, size) => {
      const one = size / 2 / FAR, at = (x) => size / 2 + x * one;
      if (painted?.size !== size) [painted, seenFor] = [{ size, ...paintSpace(size), spot: paintSpot(Math.ceil(RADAR * one)), mask: sheet(size), all: sheet(size) }, ""];
      const wanted = [Math.round(ship.x * one), Math.round(ship.y * one), trail.length].join();
      if (seenFor === wanted) return painted.all;
      seenFor = wanted;
      const { dark, clear, spot, mask, all } = painted, m = mask.getContext("2d"), to = all.getContext("2d");
      m.globalCompositeOperation = "source-over";
      m.clearRect(0, 0, size, size);
      for (const mark of [...trail, ship]) m.drawImage(spot, at(mark.x) - spot.width / 2, at(mark.y) - spot.height / 2);
      m.globalCompositeOperation = "source-in";
      m.drawImage(clear, 0, 0);
      to.drawImage(dark, 0, 0);
      to.drawImage(mask, 0, 0);
      return all;
    };
  };
  const ground = grounds(), smallGround = grounds();

  /** Something warm, and nobody knows what. The nearer we are, the better one knows where. */
  function drawHidden(mark, ship, [x, y], one, now, large = 1) {
    const far = Math.hypot(mark.x - ship.x, mark.y - ship.y), off = Math.min(VAGUE, Math.max(0, far - RADAR) * CLEARING), way = diceOf(mark.x + mark.y * 3)() * 7, blur = off / VAGUE;
    const [hx, hy] = [x + (mark.x + Math.cos(way) * off) * one, y + (mark.y + Math.sin(way) * off) * one], reach = (26 + blur * 18) * Math.min(1, Math.max(0.6, one * 10.2)) * large;
    for (let k = 0; k < 3; k++) {
      const turn = now / (5200 + k * 1700) + mark.x + k * 2.1, px = hx + Math.cos(turn) * reach * 0.3, py = hy + Math.sin(turn * 1.3) * reach * 0.3, light = c.createRadialGradient(px, py, 0, px, py, reach);
      ["rgb(255 130 70 / 0.26)", "rgb(217 74 36 / 0.16)", "rgb(217 74 36 / 0)"].forEach((color, i) => light.addColorStop([0, 0.3, 1][i], color));
      c.fillStyle = light;
      c.fillRect(px - reach, py - reach, reach * 2, reach * 2);
    }
  }

  /** The storm around the middle of space at `x`, `y`, brightest at its edge, which rolls slowly. It begins `near` away, gets dark over `deep`, and is painted as far as `far`. */
  function drawGas(x, y, near, deep, far, wave, time) {
    const gas = c.createRadialGradient(x, y, near, x, y, near + deep);
    [[0, "#f0d6ff"], [0.04, "#a44df0"], [0.16, "#5a1f96"], [0.5, "#2a0e47"], [1, "#12071c"]].forEach(([at, color]) => gas.addColorStop(at, color));
    c.fillStyle = gas;
    c.beginPath();
    c.rect(x - far, y - far, far * 2, far * 2);
    for (let i = 180; i >= 0; i--) {
      const way = (i / 180) * Math.PI * 2, off = near + wave * (Math.abs(Math.sin(way * 21 + time * 0.3)) + 0.6 * Math.sin(way * 34 - time * 0.5));
      c[i === 180 ? "moveTo" : "lineTo"](x + Math.cos(way) * off, y + Math.sin(way) * off);
    }
    c.fill();
  }

  /** Something that the radar has found, `size` large: a diamond if it has a name, and else a dot. What is urgent has a ring that beats. */
  function drawMark({ name, color, isUrgent }, x, y, size, now, still) {
    const beat = isUrgent && !still ? 0.5 + 0.5 * Math.sin(now / 220) : 0, alpha = c.globalAlpha;
    if (beat) {
      c.strokeStyle = color;
      c.globalAlpha = alpha * 0.6 * (1 - beat);
      c.lineWidth = 2;
      c.beginPath();
      c.arc(x, y, size * (1.2 + beat), 0, 7);
      c.stroke();
      c.globalAlpha = alpha;
    }
    c.fillStyle = color;
    c.beginPath();
    if (name) for (const [dx, dy] of [[0, -1], [0.8, 0], [0, 1], [-0.8, 0]]) c.lineTo(x + dx * size, y + dy * size);
    else c.arc(x, y, size, 0, 7);
    c.fill();
  }

  /** Our ship at a place, and where it will be in some seconds if nobody does anything. */
  function drawShip({ vx, vy }, heading, x, y, long, one) {
    if (Math.hypot(vx, vy) > 3) {
      c.strokeStyle = "#bfe9ff";
      c.lineWidth = 1.5;
      c.setLineDash([3, 4]);
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + vx * one * 8, y + vy * one * 8);
      c.stroke();
      c.setLineDash([]);
    }
    c.save();
    c.translate(x, y);
    c.rotate(heading);
    c.fillStyle = "#fff";
    c.strokeStyle = "#07090e";
    c.lineWidth = 2;
    c.beginPath();
    for (const [dx, dy] of [[1.3, 0], [-0.9, -0.75], [-0.5, 0], [-0.9, 0.75]]) c.lineTo(dx * long, dy * long);
    c.closePath();
    c.stroke();
    c.fill();
    c.restore();
  }

  /** The radar: a thin circle with a mark for every 30 degrees, and a light that goes round. */
  function drawRadar(sx, sy, reach, now, still) {
    if (!still && c.createConicGradient) {
      const sweep = c.createConicGradient(((now % ROUND) / ROUND) * Math.PI * 2, sx, sy);
      [[0, 0], [0.8, 0], [1, 0.13]].forEach(([at, alpha]) => sweep.addColorStop(at, `rgb(${PALE} / ${alpha})`));
      c.fillStyle = sweep;
      c.beginPath();
      c.arc(sx, sy, reach, 0, 7);
      c.fill();
    }
    c.strokeStyle = `rgb(${PALE} / 0.5)`;
    c.lineWidth = 1;
    c.beginPath();
    c.arc(sx, sy, reach, 0, Math.PI * 2);
    for (let k = 0; k < 12; k++) {
      const [cos, sin] = [Math.cos((k * Math.PI) / 6), Math.sin((k * Math.PI) / 6)], long = k % 3 ? 3 : 7;
      c.moveTo(sx + cos * reach, sy + sin * reach);
      c.lineTo(sx + cos * (reach - long), sy + sin * (reach - long));
    }
    c.stroke();
  }

  /** Where the map is on the screen: how large it is, how far it goes from its middle, where that is, and how large a unit of space is. */
  function frame() {
    const { width, height } = view, size = Math.min(width - 24, height - (height < 480 ? 20 : 150)), reach = size / 2 - 8;
    return { size, reach, x: width / 2, y: height < 480 ? height / 2 : height / 2 + 45, one: reach / FAR };
  }

  return {
    /** Which place in space is there on the screen, or null next to the map. */
    placeAt([px, py]) {
      const { x, y, one, reach } = frame();
      return Math.max(Math.abs(px - x), Math.abs(py - y)) < reach ? { x: (px - x) / one, y: (py - y) / one } : null;
    },
    /** Call it for every frame while it is open, with where we are and what else there is. `target` is where whoever steers points with the wormhole, or null. */
    draw(ship, space, marks, now, target = null) {
      const { seconds, heading, storm, trail } = space, { width, height } = view, { size, reach, x, y, one } = frame(), on = (at) => [x + at.x * one, y + at.y * one], still = isStill();
      onPage();
      c.fillStyle = "#050507b0";
      c.fillRect(0, 0, width, height);
      drawPanel(x - size / 2, y - size / 2, size, size);
      c.save();
      c.beginPath();
      c.rect(x - reach, y - reach, reach * 2, reach * 2);
      c.clip();
      const time = still ? 0 : now / 1000, [sx, sy] = on(ship);
      c.drawImage(ground(ship, trail, Math.round(reach * 2 * devicePixelRatio)), x - reach, y - reach, reach * 2, reach * 2);
      drawRadar(sx, sy, RADAR * one, now, still);
      for (const mark of marks) if (mark.isHidden) drawHidden(mark, ship, [x, y], one, time * 1000);
      drawGas(x, y, Math.max(0, storm * one), reach * 0.45, reach, size * 0.004, time);
      const letters = Math.max(12, Math.min(16, size / 40));
      for (const mark of marks) {
        if (mark.isHidden) continue;
        // What is further away than the map goes is at its edge.
        const [mx, my] = on(mark).map((at, i) => Math.max((i ? y : x) - reach + 10, Math.min((i ? y : x) + reach - 10, at)));
        drawMark(mark, mx, my, mark.size, now, still);
        // Whoever opens the map for the first time isn't told that all of it is new.
        if (mark.name && !mark.isUrgent && !news.has(mark.name)) news.set(mark.name, isFirst ? -Infinity : now);
        const age = now - (news.get(mark.name) ?? -Infinity);
        if (age < NEWS && !still) {
          c.strokeStyle = `rgb(${PALE} / ${0.8 * (1 - age / NEWS)})`;
          c.lineWidth = 1.5;
          c.beginPath();
          c.arc(mx, my, 12 + (age / NEWS) * 34, 0, 7);
          c.stroke();
        }
        if (mark.name) say(mark.name.toUpperCase(), mx, my + mark.size + letters * 0.8, letters, mark.color);
      }
      isFirst = false;
      if (target) drawTarget(c, space, ship, target, on, one, now);
      drawShip(ship, heading, sx, sy, Math.max(9, size / 55), one);
      c.restore();
      if (seconds > CLOSES) say("THE STORM CLOSES IN", x, y - size / 2 + 24, letters * 1.2, `rgb(${VIOLET})`);
    },
    /** The small one, for whoever steers. The ship is in the middle and the bow on the right, as on the rest of their screen, so whatever is up here is also up there. Call it for every frame. */
    drawSmall(ship, { heading, storm, trail }, marks, now) {
      // As much room as there is next to `.top` in style.css, and on a phone on its side, above the buttons
      const { width, height } = view, beside = (width - (width <= 480 ? width - 176 : Math.min(440, width - 190))) / 2, reach = Math.min(LARGEST, height * 0.3, beside - EDGE - 4) / 2, one = reach / AROUND, still = isStill();
      const [sin, cos] = [Math.sin(heading), Math.cos(heading)];
      onPage();
      c.save();
      c.translate(width - EDGE - reach, TOP + reach);
      c.beginPath();
      c.arc(0, 0, reach, 0, 7);
      c.fillStyle = "#0e1015";
      c.fill();
      c.save();
      c.clip();
      c.save();
      c.rotate(-heading);
      const [x, y] = [-ship.x * one, -ship.y * one], half = FAR * one;
      c.drawImage(smallGround(ship, trail, Math.round(half * 2 * devicePixelRatio)), x - half, y - half, half * 2, half * 2);
      for (const mark of marks) if (mark.isHidden) drawHidden(mark, ship, [x, y], one, still ? 0 : now, 0.5);
      drawGas(x, y, Math.max(0, storm * one), reach * 1.2, Math.hypot(x, y) + reach, reach * 0.012, still ? 0 : now / 1000);
      c.restore();
      c.strokeStyle = `rgb(${PALE} / 0.3)`;
      c.lineWidth = 1;
      c.beginPath();
      c.arc(0, 0, RADAR * one, 0, 7);
      c.stroke();
      drawShip({ vx: ship.vx * cos + ship.vy * sin, vy: ship.vy * cos - ship.vx * sin }, 0, 0, 0, Math.max(5, reach / 12), one);
      c.restore();
      c.strokeStyle = "#6b6f78";
      c.lineWidth = 1.5;
      c.beginPath();
      c.arc(0, 0, reach, 0, 7);
      c.stroke();
      for (const mark of marks) {
        if (mark.isHidden) continue;
        const [dx, dy] = [(mark.x - ship.x) * one, (mark.y - ship.y) * one], far = Math.hypot(dx, dy), part = Math.min(1, (reach - 1) / far || 1);
        // What has a name is at the rim when it is further away.
        if (part < 1 && !mark.name) continue;
        c.globalAlpha = part < 1 && !mark.isUrgent ? 0.6 : 1;
        drawMark(mark, (dx * cos + dy * sin) * part, (dy * cos - dx * sin) * part, Math.max(1.4, mark.size * (part < 1 ? 0.5 : 0.62)), now, still);
      }
      c.restore();
    },
  };
}

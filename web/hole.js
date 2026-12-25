// The black hole that the cannon opens at full power, and how space bends around it. What it does is in `live/hole.blood`.

import { bake, glows, noise, smooth } from "./fire.js";
import { isStill } from "./paint.js";

/** How many seconds one is there (`HOLE_LASTS` in Blood), and how far from its middle, in units, it is black, the light around it goes, and everything looks bent. */
const LASTS = 3, BLACK = 4.4, DISK = 14, BENT = 30;

/** Its numbers, in the order of `put_holes` in Blood. */
export const readHoles = (next) => Array.from({ length: next() }, () => ({ x: next(), y: next(), vx: next(), vy: next(), left: next() }));

/** What falls in glows in a spiral, white near the black and red outside. */
const disk = bake(256, 256, (x, y) => {
  const [dx, dy] = [(x - 0.5) * 2, (y - 0.5) * 2], far = Math.hypot(dx, dy), way = Math.atan2(dy, dx) + 7 * Math.sqrt(far), streaks = noise(Math.cos(way) * 5 + far * 9 + 20, Math.sin(way) * 5 + 20, 3) * 0.6 + noise(Math.cos(way) * 13 + 20, Math.sin(way) * 13 + far * 24 + 20, 4) * 0.4;
  const hot = smooth(0, 1, 1 - (far - 0.3) / 0.42), bright = smooth(0.29, 0.34, far) * (1 - far) ** 1.4 * 1.9 * (0.25 + 1.3 * streaks);
  return [1, 0.3 + 0.6 * hot, 0.08 + 0.68 * hot * hot, Math.max(0, Math.min(1, bright))];
});

export function holes(view) {
  const { c } = view, copy = document.createElement("canvas"), k = copy.getContext("2d");

  /** Draws what is there already once more, larger and turned the nearer it is to the middle, as light goes around something heavy. */
  function bend([x, y], much) {
    const ratio = devicePixelRatio, [px, py] = [x * ratio, y * ratio], reach = Math.round(BENT * view.scale * ratio), long = reach * 2, RINGS = 24;
    if (copy.width !== long) copy.width = copy.height = long;
    else k.clearRect(0, 0, long, long);
    k.drawImage(c.canvas, Math.round(px - reach), Math.round(py - reach), long, long, 0, 0, long, long);
    c.save();
    c.setTransform(1, 0, 0, 1, px, py);
    const dark = c.createRadialGradient(0, 0, 0, 0, 0, reach);
    for (const [at, alpha] of [[0, 1], [0.35, 0.95], [0.7, 0.5], [1, 0]]) dark.addColorStop(at, `rgb(5 5 8 / ${alpha * much})`);
    c.fillStyle = dark;
    c.fillRect(-reach, -reach, long, long);
    for (let i = 1; i < RINGS; i++) {
      const far = 1 - i / RINGS, near = 1 - far;
      c.save();
      c.beginPath();
      c.arc(0, 0, reach * far, 0, 7);
      c.clip();
      c.rotate(-near * near * 1.5 * much);
      const size = 1 + near * near * 1.6 * much;
      c.scale(size, size);
      c.drawImage(copy, -reach, -reach);
      c.restore();
    }
    c.restore();
  }

  return function draw({ holes }, now) {
    for (const { x, y, left } of holes) {
      const at = view.onScreen(x, y), far = BENT * view.scale;
      if (at[0] < -far || at[1] < -far || at[0] > view.width + far || at[1] > view.height + far) continue;
      // It opens quickly, and gets small just before it falls in on itself.
      const age = Math.max(0, LASTS - left), open = 1 - (1 - Math.min(1, age / 0.4)) ** 3, much = open * Math.min(1, 0.15 + left / 0.35), size = much * (1 + 0.03 * Math.sin(now / 70));
      if (much <= 0) continue;
      bend(at, much);
      c.save();
      c.translate(x, y);
      c.globalCompositeOperation = "lighter";
      const put = (picture, reach, strong) => {
        c.globalAlpha = strong;
        c.drawImage(picture, -reach, -reach, reach * 2, reach * 2);
      };
      put(glows.ember, DISK * 1.7 * size, 0.4);
      // Streaks that fall in
      c.strokeStyle = "#ffb05a";
      c.lineCap = "round";
      for (let i = 0; i < 30; i++) {
        const part = (now / 1000 + i * 0.618) % 1, reach = (BLACK + 24 * (1 - part) ** 1.3) * size, way = i * 2.4 + part * part * 4;
        c.globalAlpha = 0.7 * Math.sin(part * Math.PI);
        c.lineWidth = 0.12 + 0.25 * part;
        c.beginPath();
        c.arc(0, 0, reach, way, way + 0.18 + 0.4 * part);
        c.stroke();
      }
      for (const [turn, reach, strong] of [[now / 260, 1, 1], [now / 410 + 2, 1.25, 0.55]]) {
        c.save();
        c.rotate(isStill() ? 0 : turn);
        put(disk, DISK * reach * size, strong);
        c.restore();
      }
      c.globalCompositeOperation = "source-over";
      c.globalAlpha = 1;
      c.fillStyle = "#000";
      c.beginPath();
      c.arc(0, 0, BLACK * size, 0, 7);
      c.fill();
      c.lineWidth = 0.35 * size;
      c.strokeStyle = "#fff3df";
      c.stroke();
      c.restore();
    }
  };
}

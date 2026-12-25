// What the ship does at full power, as one sees it: the wave that goes out from it, and the afterburner. The rules are in `live/powers.blood`.

import { isStill } from "./paint.js";
import { DEEP, WIDE } from "./ship.js";

/** The same as `WAVE_REACH` and `TAIL_LONG` there, and `DASH` and `DASH_LOAD` in live/fit.blood, in moments. */
const WAVE = { reach: 125, long: 650 }, TAIL = { from: -25, long: 85 }, DASH = 14, DASH_LOAD = 160;

/** Whether the afterburner burns. */
export const isDashing = ({ dash }) => dash > DASH_LOAD - DASH;

export function powers(view) {
  const { c } = view;
  let waves = [], burns = 0, embers = [];
  return {
    /** A wave goes out. */
    wave: (now) => waves.push(now),
    draw({ fit }, now, seconds) {
      burns += ((isDashing(fit) ? 1 : 0) - burns) * (1 - Math.exp(-seconds * (isDashing(fit) ? 18 : 6)));
      waves = waves.filter((at) => now - at < WAVE.long);
      const [x, y] = [WIDE / 2, DEEP / 2];
      c.save();
      c.globalCompositeOperation = "lighter";
      for (const at of waves) {
        const part = (now - at) / WAVE.long, far = 20 + (WAVE.reach - 20) * (1 - (1 - part) ** 2.5), light = c.createRadialGradient(x, y, far * 0.72, x, y, far);
        light.addColorStop(0, "#ff4a2600");
        light.addColorStop(0.8, "#ff8a3c60");
        light.addColorStop(1, "#ffe2b8d0");
        c.globalAlpha = (1 - part) ** 1.3;
        c.fillStyle = light;
        c.beginPath();
        c.arc(x, y, far, 0, 7);
        c.fill();
        c.lineWidth = 2.4 * (1 - part) + 0.3;
        c.strokeStyle = "#fff3dc";
        c.stroke();
      }
      if (burns > 0.02) {
        // One long flame from each engine, that melt into each other.
        const flicker = isStill() ? 1 : 1 + 0.07 * Math.sin(now / 21) + 0.05 * Math.sin(now / 9), long = TAIL.long * burns * flicker;
        for (const [wide, color, hot] of [[1, "#ff4a26", 0.34], [0.72, "#ff8a3c", 0.4], [0.42, "#ffe2b8", 0.62]]) for (const side of [-1, 1]) {
          const mid = y + side * 13, light = c.createLinearGradient(TAIL.from, 0, TAIL.from - long, 0);
          light.addColorStop(0, color);
          light.addColorStop(0.55, `${color}90`);
          light.addColorStop(1, `${color}00`);
          c.globalAlpha = hot * burns;
          c.fillStyle = light;
          c.beginPath();
          c.moveTo(TAIL.from, mid - 6 * wide);
          c.quadraticCurveTo(TAIL.from - long * 0.4, mid - 17 * wide, TAIL.from - long * (0.7 + 0.3 * wide), mid - side * 4);
          c.quadraticCurveTo(TAIL.from - long * 0.4, mid + 17 * wide, TAIL.from, mid + 6 * wide);
          c.fill();
        }
        if (!isStill()) for (let i = 0; i < 3; i++) embers.push({ x: TAIL.from - Math.random() * 30, y: y + (Math.random() * 2 - 1) * 24, vx: -60 - Math.random() * 110, vy: (Math.random() * 2 - 1) * 16, age: 0 });
      }
      for (const one of embers) {
        one.age += seconds;
        c.globalAlpha = Math.max(0, 1 - one.age / 0.7);
        c.strokeStyle = "#ffb070";
        c.lineWidth = 0.5;
        c.beginPath();
        c.moveTo(one.x, one.y);
        one.x += one.vx * seconds;
        one.y += one.vy * seconds;
        c.lineTo(one.x - one.vx * 0.04, one.y - one.vy * 0.04);
        c.stroke();
      }
      embers = embers.filter(({ age }) => age < 0.7);
      c.restore();
    },
  };
}

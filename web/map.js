// The map, which everyone can open wherever they are, with M or the button for it. It covers the screen while it is open: the storm around everything, our ship, and what is out there.
//
// Whatever has a place in space can be on it. A file that knows such things gives marks for them, `{ x, y, name, color, size, isUrgent }`, and `hold.js` puts them together (`marksOf` there).

import { isStill } from "./paint.js";
import { VIOLET } from "./storm.js";

/** How far the map goes from the middle, in units of space, and how much further than that the storm is painted. */
const FAR = 1330;

export function map(view, { onPage, drawPanel, say }) {
  const { c } = view;
  return {
    /** Call it for every frame while it is open, with where we are and what else there is. */
    draw(ship, { heading, storm }, marks, now) {
      const { width, height } = view, size = Math.min(width - 24, height - (height < 480 ? 20 : 150)), reach = size / 2 - 8, x = width / 2, y = height < 480 ? height / 2 : height / 2 + 45, one = reach / FAR, on = (at) => [x + at.x * one, y + at.y * one], still = isStill();
      onPage();
      c.fillStyle = "#050507b0";
      c.fillRect(0, 0, width, height);
      drawPanel(x - size / 2, y - size / 2, size, size);
      c.save();
      c.beginPath();
      c.rect(x - reach, y - reach, reach * 2, reach * 2);
      c.clip();
      c.fillStyle = "#07090e";
      c.fillRect(x - reach, y - reach, reach * 2, reach * 2);
      // The storm, brightest at its edge, which rolls slowly
      const near = Math.max(0, storm * one), gas = c.createRadialGradient(x, y, near, x, y, near + reach * 0.45);
      [[0, "#f0d6ff"], [0.04, "#a44df0"], [0.16, "#5a1f96"], [0.5, "#2a0e47"], [1, "#12071c"]].forEach(([at, color]) => gas.addColorStop(at, color));
      c.fillStyle = gas;
      c.beginPath();
      c.rect(x - reach, y - reach, reach * 2, reach * 2);
      const time = still ? 0 : now / 1000;
      for (let i = 180; i >= 0; i--) {
        const way = (i / 180) * Math.PI * 2, far = near + size * 0.004 * (Math.abs(Math.sin(way * 21 + time * 0.3)) + 0.6 * Math.sin(way * 34 - time * 0.5));
        c[i === 180 ? "moveTo" : "lineTo"](x + Math.cos(way) * far, y + Math.sin(way) * far);
      }
      c.fill();
      // Rings for how far it is, from the middle
      c.strokeStyle = "#bfe9ff18";
      c.lineWidth = 1;
      for (const far of [400, 800]) if (far < storm) {
        c.beginPath();
        c.arc(x, y, far * one, 0, 7);
        c.stroke();
      }
      const letters = Math.max(12, Math.min(16, size / 40));
      for (const mark of marks) {
        // What is further away than the map goes is at its edge.
        const [mx, my] = on(mark).map((at, i) => Math.max((i ? y : x) - reach + 10, Math.min((i ? y : x) + reach - 10, at))), beat = mark.isUrgent && !still ? 0.5 + 0.5 * Math.sin(now / 220) : 0;
        if (beat) {
          c.strokeStyle = mark.color;
          c.globalAlpha = 0.6 * (1 - beat);
          c.lineWidth = 2;
          c.beginPath();
          c.arc(mx, my, mark.size * (1.2 + beat), 0, 7);
          c.stroke();
          c.globalAlpha = 1;
        }
        c.fillStyle = mark.color;
        c.beginPath();
        if (mark.name) for (const [dx, dy] of [[0, -1], [0.8, 0], [0, 1], [-0.8, 0]]) c.lineTo(mx + dx * mark.size, my + dy * mark.size);
        else c.arc(mx, my, mark.size, 0, 7);
        c.fill();
        if (mark.name) say(mark.name.toUpperCase(), mx, my + mark.size + letters * 0.8, letters, mark.color);
      }
      // Our ship, and where it will be in some seconds if nobody does anything
      const [sx, sy] = on(ship), speed = Math.hypot(ship.vx, ship.vy);
      if (speed > 3) {
        c.strokeStyle = "#bfe9ff";
        c.lineWidth = 1.5;
        c.setLineDash([3, 4]);
        c.beginPath();
        c.moveTo(sx, sy);
        c.lineTo(sx + ship.vx * one * 8, sy + ship.vy * one * 8);
        c.stroke();
        c.setLineDash([]);
      }
      c.translate(sx, sy);
      c.rotate(heading);
      const long = Math.max(9, size / 55);
      c.fillStyle = "#fff";
      c.strokeStyle = "#07090e";
      c.lineWidth = 2;
      c.beginPath();
      for (const [dx, dy] of [[1.3, 0], [-0.9, -0.75], [-0.5, 0], [-0.9, 0.75]]) c.lineTo(dx * long, dy * long);
      c.closePath();
      c.stroke();
      c.fill();
      c.restore();
      if (storm < 1190) say("THE STORM CLOSES IN", x, y - size / 2 + 24, letters * 1.2, `rgb(${VIOLET})`);
    },
  };
}

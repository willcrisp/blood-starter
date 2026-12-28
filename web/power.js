// The reactors of the ship: what a pulse has turned off and how long that is so, at the top of the screen, whether the guns are overcharged, and what a pulse looks like on board. The rules are in `live/power.blood`.

import { el } from "./kit.js";
import { isStill } from "./paint.js";
import { DEEP, WIDE } from "./ship.js";

/** The systems in the order of the numbers there, each with its sign in a square of 24 by 24. */
const SYSTEMS = [
  { name: "Guns", sign: "M12 5a7 7 0 1 0 0 14a7 7 0 1 0 0-14M12 1v7M12 16v7M1 12h7M16 12h7" },
  { name: "Engines", sign: "M20 6h-7l-3 6 3 6h7zM10 9l-7 3 7 3" },
  { name: "Shields", sign: "M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z" },
];
const GUNS_RUN = 0, SHIELDS_RUN = 2;
export const ENGINES_RUN = 1;
/** How long a pulse turns something off, in seconds: `DARK` in Blood. */
const DARK = 5;
/** How long the lights flicker after a pulse. */
const FLICKERS = 1400;

/** The numbers of `put_power` in Blood: `what` is off, or was the last time, for `out` more seconds, `over` is how much of an overcharge is left, from 1 to 0, and `isFull` whether that is for the shields too. */
export const readPower = (next) => ({ what: next(), out: next(), over: next(), isFull: next() === 1 });

export const isOff = ({ what, out }, i) => out > 0 && what === i;
const isOver = ({ over, isFull }, i) => over > 0 && (i === GUNS_RUN || (i === SHIELDS_RUN && isFull));

function drawn(sign) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"), path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  path.setAttribute("d", sign);
  svg.append(path);
  return svg;
}

/** `main` is the screen of the run, and `c` where the ship is drawn. */
export function power(main, c) {
  let pulsedAt = -Infinity;
  // Only there while a system is off or overcharged.
  const chips = SYSTEMS.map(({ name, sign }) => {
    const word = el("span", {}), left = el("i", {});
    return { name, word, left, node: el("li", { class: "gone" }, drawn(sign), word, left) };
  });
  // Above whoever is after us, as their words come and go.
  main.querySelector(".top .threat").before(el("ul", { class: "powers", ariaLabel: "Power" }, ...chips.map(({ node }) => node)));

  return {
    /** The lights go out: a pulse has gone through the ship. */
    pulsed: (at) => (pulsedAt = at),
    /** Call it for every frame. */
    update({ power: now, over }) {
      chips.forEach(({ name, word, left, node }, i) => {
        const off = isOff(now, i), more = !off && isOver(now, i);
        node.classList.toggle("gone", over > 0 || (!off && !more));
        node.classList.toggle("off", off);
        if (!off && !more) return;
        const says = off ? `${name} off` : `${name} ×2`;
        if (word.textContent !== says) word.textContent = says;
        left.style.width = `${100 * (off ? Math.min(1, now.out / DARK) : now.over)}%`;
      });
    },

    // ---- On the ship ----

    /** After a pulse, it gets dark on board, the lights come back in jerks, and small bolts run over the hull. */
    drawDark(at) {
      const age = at - pulsedAt;
      if (age < 0 || age > FLICKERS) return;
      const part = 1 - age / FLICKERS, flicker = isStill() ? 0.7 : 0.55 + 0.45 * Math.sign(Math.sin(age / 37) + Math.sin(age / 61));
      c.save();
      c.fillStyle = "#050609";
      c.globalAlpha = 0.75 * part * flicker;
      c.fillRect(0, 0, WIDE, DEEP);
      c.globalCompositeOperation = "lighter";
      c.strokeStyle = "#bfe9ff";
      c.lineCap = "round";
      c.globalAlpha = part;
      const turn = isStill() ? 0 : Math.floor(at / 55);
      for (let i = 0; i < 9; i++) {
        const noise = (n) => ((Math.sin((i * 13.7 + turn * 7.1 + n) * 127.1) * 43758.5) % 1 + 1) % 1;
        let x = -25 + 120 * noise(0), y = (i % 2 ? -3 : DEEP + 3);
        c.lineWidth = 0.18 + 0.3 * noise(1);
        c.beginPath();
        c.moveTo(x, y);
        for (let k = 2; k < 8; k++) c.lineTo((x += (noise(k) - 0.3) * 7), (y += (noise(k + 9) - 0.5) * 5));
        c.stroke();
      }
      c.restore();
    },
  };
}

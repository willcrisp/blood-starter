// The power of the ship: the console in the engine room that spreads it, the three rows at the top that say how it is spread, and what a pulse looks like. The rules are in `live/power.blood`.
//
// At the console, W and S choose a system, A and D take a bar away or give it one, and Space overcharges it, for an engineer who has learned that. With a mouse or a finger, one touches it.

import { el } from "./kit.js";
import { isStill } from "./paint.js";
import { DEEP, WIDE } from "./ship.js";
import { ROLES } from "./stoker.js";

/** The systems in the order of the numbers there, each with its sign in a square of 24 by 24. */
const SYSTEMS = [
  { name: "Guns", sign: "M12 5a7 7 0 1 0 0 14a7 7 0 1 0 0-14M12 1v7M12 16v7M1 12h7M16 12h7" },
  { name: "Engines", sign: "M20 6h-7l-3 6 3 6h7zM10 9l-7 3 7 3" },
  { name: "Shields", sign: "M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z" },
];
/** The most bars there can be, `OVERCHARGES` as `pick` says it, which branch of the engineer it is, and the talents there to overcharge one system, and all, as bits: `MINI` and `CAP_LEFT`. */
const MOST = 7, OVERCHARGES = 65, BRANCH = 2, OVERCHARGED = 8, FULL_BURN = 64;
/** So long, in milliseconds, a choice is said, so that it can't get lost. */
const SAYS = 300;
/** How long the lights flicker after a pulse. */
const FLICKERS = 1400;

/** The numbers of `put_power` in Blood. For each system: how many bars are `set`, how many have arrived (`at`), and whether a pulse took one. `dark` is how many seconds until those are back, `over` how much of an overcharge is left, from 1 to 0, `which` system that is, or 3 for all, and `load` how far the next one is. */
export const readPower = (next) => ({ systems: SYSTEMS.map(() => ({ set: next(), at: next(), gone: next() })), dark: next(), over: next(), which: next(), load: next() });

export const isOn = ({ at }) => at >= 1;
const isOver = ({ over, which }, i) => over > 0 && (which === i || which === SYSTEMS.length);
/** How strong a system is, in percent: `Power.much` in Blood. */
const muchOf = (power, i) => (isOn(power.systems[i]) ? Math.round(50 + 25 * power.systems[i].at) * (isOver(power, i) ? 2 : 1) : 0);

function drawn(sign) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"), path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  path.setAttribute("d", sign);
  svg.append(path);
  return svg;
}
/** Bars, one after another: those that are there, those on their way, and those that a pulse took. */
function bars() {
  const all = Array.from({ length: MOST }, () => el("i", {}));
  return {
    node: el("span", { class: "bars", ariaHidden: "true" }, ...all),
    show({ at, gone }, set) {
      all.forEach((one, i) => (one.className = i < set ? (i < Math.floor(at + 0.01) ? "on" : "comes") : i < set + gone ? "lost" : ""));
    },
  };
}

/** `main` is the screen of the run, `room` who is in it, and `c` where the ship is drawn. */
export function power(main, room, c) {
  // ---- At the top, for everyone ----

  const rows = SYSTEMS.map(({ name, sign }) => {
    const all = bars();
    return { all, node: el("li", { title: name, ariaLabel: name }, drawn(sign), all.node) };
  });
  const strip = el("ul", { class: "powers", ariaLabel: "Power" }, ...rows.map(({ node }) => node));
  // Above whoever is after us, as their words come and go.
  main.querySelector(".top .threat").before(strip);

  // ---- At the console ----

  let panel = null, lines = [], row = 0, wish = null, asked = 0, saidAt = -Infinity, now = null, knows = 0, pulsedAt = -Infinity;
  const isSaid = () => performance.now() - saidAt < SAYS;
  const setNow = () => (wish && isSaid() ? wish : now.systems.map(({ set }) => set));

  /** One bar more or less for a system. It comes from whoever has the most of the others, or goes to the one with the fewest. */
  function move(i, more) {
    if (!now) return;
    row = i;
    const set = [...setNow()], others = [0, 1, 2].filter((k) => k !== i).sort((a, b) => (set[b] - set[a]) * more || a - b), other = others[0];
    if (more > 0 ? set[other] === 0 : set[i] === 0) return;
    set[i] += more;
    set[other] -= more;
    [wish, asked, saidAt] = [set, 0, performance.now()];
  }
  const canOver = () => knows & OVERCHARGED && now?.load >= 1;
  function overcharge() {
    if (canOver()) [wish, asked, saidAt] = [null, OVERCHARGES + row, performance.now()];
  }

  function open() {
    row = 0;
    lines = SYSTEMS.map(({ name, sign }, i) => {
      const all = bars(), much = el("b", { class: "much" }), button = (text, label, more) => el("button", { type: "button", tabIndex: -1, ariaLabel: `${label} ${name}`, onclick: () => move(i, more) }, text);
      return { all, much, node: el("div", { class: "system", role: "group", ariaLabel: name, onpointerdown: () => (row = i) }, drawn(sign), el("h3", {}, name), button("−", "Less for", -1), all.node, button("+", "More for", 1), much) };
    });
    const over = el("button", { type: "button", class: "over", tabIndex: -1, onclick: overcharge }, el("i", {}), el("span", {}));
    panel = { over, node: el("section", { class: "console panel", ariaLabel: "Where the power goes" }, ...lines.map(({ node }) => node), over) };
    main.append(panel.node);
  }

  return {
    get isOpen() {
      return panel !== null;
    },
    /** What `pick` in `room.push` has to say, or 0. */
    get pick() {
      if (!panel || !isSaid()) return 0;
      return asked || (wish ? 1 + wish[0] * 8 + wish[1] : 0);
    },
    /** One of the keys for running. */
    press([aside, down]) {
      if (!panel) return;
      if (down) row = (row + down + SYSTEMS.length) % SYSTEMS.length;
      if (aside) move(row, aside);
    },
    overcharge,
    /** The lights go out: a pulse has gone through the ship. */
    pulsed: (at) => (pulsedAt = at),
    /** Call it for every frame. */
    update(space, isAt) {
      now = space.power;
      const me = room.people.find(({ id }) => id === room.you);
      knows = me && ROLES[me.role] === "Engineer" ? me.talents[BRANCH] : 0;
      strip.classList.toggle("dark", now.dark > 0);
      rows.forEach(({ all, node }, i) => {
        all.show(now.systems[i], now.systems[i].set);
        node.classList.toggle("off", !isOn(now.systems[i]));
        node.classList.toggle("over", isOver(now, i));
      });
      if (!isAt) {
        panel?.node.remove();
        panel = null;
        return;
      }
      if (!panel) open();
      const set = setNow();
      lines.forEach(({ all, much, node }, i) => {
        all.show(now.systems[i], set[i]);
        node.classList.toggle("near", i === row);
        node.classList.toggle("off", !isOn(now.systems[i]));
        node.classList.toggle("over", isOver(now, i));
        const says = isOn(now.systems[i]) ? `${muchOf(now, i)}%` : "Off";
        if (much.textContent !== says) much.textContent = says;
      });
      const { over, node } = panel;
      node.classList.toggle("dark", now.dark > 0);
      over.hidden = !(knows & OVERCHARGED);
      over.disabled = !canOver();
      over.firstChild.style.width = `${100 * now.load}%`;
      const says = `Overcharge ${knows & FULL_BURN ? "everything" : SYSTEMS[row].name.toLowerCase()}`;
      if (over.lastChild.textContent !== says) over.lastChild.textContent = says;
    },

    // ---- On the ship ----

    /** The lights of the console, which say the same. */
    drawConsole({ power: { systems } }) {
      systems.forEach((one, i) => {
        const y = 15.8 + 1.2 * i + 0.24;
        c.fillStyle = "#0b0c0f";
        c.fillRect(13.1, y, 0.8, 0.72);
        for (let k = 0; k < MOST; k++) {
          c.fillStyle = k < Math.floor(one.at + 0.01) ? "#ff8a3c" : k < one.set ? "#7a3018" : "#22242b";
          c.fillRect(13.13 + k * 0.108, y + 0.06, 0.075, 0.6);
        }
      });
    },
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

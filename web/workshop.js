// The console in the workshop, where crates turn into a better ship: five bars, with three steps each. The rules are in `live/fit.blood`.

import { el } from "./kit.js";

/** In the same order as in live/fit.blood: what each is called in `space.fit`, its word, and its sign, as lines in a square of 24 by 24. */
export const BARS = [
  ["speed", "Speed", "M4 6l6 6-6 6M11 6l6 6-6 6"],
  ["turning", "Turning", "M5 14a7.5 7.5 0 1 1 3.5 5M5 14l-3-3.5M5 14l3.5-3"],
  ["brakes", "Brakes", "M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16M8 12h8"],
  ["foam", "Foam", "M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z"],
  ["shield", "Shields", "M12 3l8 3v6c0 5-3.5 8-8 9.5c-4.5-1.5-8-4.5-8-9.5V6z"],
];
const STEPS = 3;

/** What to send for a step of a bar, as `Fit.build` reads it. */
const pickOf = (bar, step) => 1 + bar * STEPS + step - 1;

function sign(lines) {
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path"), svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  path.setAttribute("d", lines);
  svg.append(path);
  return svg;
}

/** The panel. `onpick` gets what to send when somebody chose something. */
export function workshop(main, onpick) {
  const crates = el("p", { class: "crates", role: "status" });
  const rows = BARS.map(([name, word, lines], i) => {
    const pips = Array.from({ length: STEPS }, () => el("i", {}));
    const row = el("button", { class: "bar", tabIndex: -1, onpointerdown: (event) => event.preventDefault(), onclick: () => ((chosen = i), self.build()) }, sign(lines), el("b", {}, word), el("span", { ariaHidden: "true" }, ...pips));
    return { row, name, word, pips };
  });
  const box = el("section", { class: "panel workshop gone", ariaLabel: "Workshop" }, crates, ...rows.map(({ row }) => row));
  main.append(box);
  let chosen = 0, fit = null, shown = "", builtAt = 0;
  const self = {
    /** Call it for every frame, with what `space.fit` is and whether we stand at the console. */
    update(now, isHere) {
      fit = now;
      box.classList.toggle("gone", !isHere);
      const state = isHere ? JSON.stringify([fit, chosen]) : "";
      if (state === shown) return;
      shown = state;
      if (!isHere) return;
      // Little boxes, as many as there are to spend
      crates.replaceChildren(...(fit.crates ? Array.from({ length: Math.min(fit.crates, 12) }, () => el("i", {})) : ["No crates"]));
      crates.ariaLabel = `${fit.crates} crates to spend`;
      rows.forEach(({ row, name, word, pips }, i) => {
        const step = fit[name], isFull = step >= STEPS;
        row.classList.toggle("chosen", i === chosen);
        row.ariaDisabled = String(isFull || !fit.crates);
        row.ariaLabel = `${word}, ${step} of ${STEPS}`;
        pips.forEach((pip, k) => {
          pip.className = k < step ? "full" : k === step && fit.crates ? "next" : "";
        });
      });
    },
    /** Goes up or down by so many bars. */
    move: (by) => (chosen = (chosen + by + BARS.length) % BARS.length),
    /** Whether there is something to spend on the chosen one. */
    canBuild: () => Boolean(fit?.crates) && fit[BARS[chosen][0]] < STEPS,
    build() {
      // Twice in a moment is a slip of the finger.
      if (!self.canBuild() || performance.now() - builtAt < 250) return;
      builtAt = performance.now();
      onpick(pickOf(chosen, fit[BARS[chosen][0]] + 1));
    },
  };
  return self;
}

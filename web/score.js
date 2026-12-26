// The points of the run, left of the time, and to its right what a win makes of them. The rules are in `live/score.blood`: only a run that is won gets the multiplier. So at the end, either it goes into the points, or it breaks.

import { count, el } from "./kit.js";
import { isStill } from "./paint.js";

/** What a boss that came at its time adds, and one at a place on the map, as `TIMED_EXTRA` and `GUARD_EXTRA` there. */
const STAKES = { timed: 0.2, guard: 0.1 };
export const stakeOf = ({ isTimed }) => `+${isTimed ? STAKES.timed : STAKES.guard}`;
/** `times` counts in tenths, as there. The × of Anton is too small to read. */
export const timesOf = (times) => `x${(times / 10).toFixed(1)}`;
/** From this multiplier on, it is as hot as it gets. */
const HOTTEST = 35;
/** For how long the points go up after a win, in milliseconds. The ending comes two seconds after it. */
const COUNTS = 1300;
/** The pieces that it breaks into: the corners of each, in percent, how far it flies, in pixels, and how much it turns. */
const PIECES = [
  ["0 0, 38% 0, 26% 55%, 0 42%", -30, 34, -80], ["38% 0, 70% 0, 56% 48%, 26% 55%", -6, 20, 50], ["70% 0, 100% 0, 100% 38%, 56% 48%", 34, 30, 95],
  ["0 42%, 26% 55%, 34% 100%, 0 100%", -40, 78, -140], ["26% 55%, 56% 48%, 68% 100%, 34% 100%", 4, 92, 60], ["56% 48%, 100% 38%, 100% 100%, 68% 100%", 42, 74, 150],
];

/** `main` already has the clock. */
export function score(main) {
  const earned = el("span", { class: "earned" }), text = el("strong", {}), more = el("em", { ariaHidden: "true" }), box = el("span", { class: "times", role: "status" }, text, more);
  main.querySelector(".top .head").prepend(earned);
  main.querySelector(".top .head").append(box);
  let was = null, shown = "", overAt = 0;

  function shatter(now) {
    box.classList.add("lost");
    box.ariaLabel = "The multiplier is lost";
    if (isStill()) return;
    for (const [corners, x, y, turn] of PIECES) {
      const piece = el("i", { ariaHidden: "true" }, text.textContent);
      piece.style.clipPath = `polygon(${corners})`;
      box.append(piece);
      piece.animate([{ transform: "none", opacity: 1 }, { transform: `translate(${x * 0.45}px, ${y * 0.1 - 7}px) rotate(${turn * 0.4}deg)`, opacity: 1, offset: 0.35 }, { transform: `translate(${x}px, ${y}px) rotate(${turn}deg)`, opacity: 0 }], { duration: 1700, easing: "cubic-bezier(.2, .6, .6, 1)", fill: "forwards" });
    }
  }

  return {
    /** Call it for every frame. */
    update({ score: { points, times }, hull, fit, over }, now) {
      const isWon = over > 0 && hull > 0;
      if (over && !overAt) {
        overAt = now;
        if (isWon) box.classList.add("won");
        else shatter(now);
      }
      // After a win, the multiplier goes into the points.
      const done = isWon ? 1 - (1 - Math.min(1, (now - overAt) / COUNTS)) ** 3 : 0, all = count(Math.floor(points * (1 + (times / 10 - 1) * done) + 0.001));
      if (all !== shown) {
        earned.textContent = shown = all;
        earned.ariaLabel = `${all} points`;
      }
      // It shakes while the ship is about to be lost, and the multiplier with it.
      box.classList.toggle("risk", !over && times > 10 && hull / fit.mostHull < 0.3);
      if (times === was) return;
      text.textContent = timesOf(times);
      box.style.setProperty("--heat", String(Math.min(1, (times - 10) / (HOTTEST - 10))));
      box.classList.toggle("any", times > 10);
      if (was !== null && times > was) {
        more.textContent = `+${((times - was) / 10).toFixed(1)}`;
        box.classList.remove("up");
        void box.offsetWidth;
        box.classList.add("up");
      }
      was = times;
    },
  };
}

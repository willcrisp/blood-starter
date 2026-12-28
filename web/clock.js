// What everyone sees at the top of the screen: how long the run goes on already, when the next of the large ones comes, and what the ship still takes. The numbers are from `live/storm.blood`, `live/health.blood` and `COMING` in `live/bosses.blood`.

import { isBlaze } from "./fire.js";
import { el } from "./kit.js";
import { clockOf } from "./paint.js";

/** When a run is over, and when each of the large ones comes, in seconds. */
const END = 1800;
export const COMING = [300, 600, 900, 1200, 1500];

export function clock(main) {
  const time = el("b", { role: "timer" }), done = el("i", {}), marks = COMING.map((at) => {
    const mark = el("s", {});
    mark.style.left = `${(at / END) * 100}%`;
    return mark;
  });
  const left = el("i", {}), lost = el("em", {}), health = el("div", { class: "health", role: "meter", ariaLabel: "Hull", ariaValueMin: "0" }, lost, left);
  main.append(el("section", { class: "top" }, el("div", { class: "head" }, time), el("div", { class: "line", ariaHidden: "true" }, done, ...marks), health));
  let was = null, shown = "";
  return {
    /** Call it for every frame. `isMending` is whether someone is at the repair station and there is something to do. */
    update({ seconds, hull, fit, over, fires }, isMending) {
      const text = clockOf(seconds);
      if (text !== shown) {
        time.textContent = shown = text;
        done.style.width = `${Math.min(100, (seconds / END) * 100)}%`;
        time.classList.toggle("late", seconds >= END && !over);
        marks.forEach((mark, i) => (mark.className = seconds >= COMING[i] ? "past" : seconds >= COMING[i] - 15 ? "soon" : ""));
      }
      // Its end is hot while something on board burns it away, and bright while someone repairs.
      health.classList.toggle("burning", !over && fires.some(isBlaze));
      health.classList.toggle("mending", isMending);
      if (hull === was) return;
      const part = Math.min(1, hull / fit.mostHull);
      // What was just lost stays there for a moment, hot, and then goes after it.
      left.style.width = lost.style.width = `${part * 100}%`;
      health.classList.toggle("low", part < 0.3);
      health.ariaValueNow = String(hull);
      health.ariaValueMax = String(fit.mostHull);
      if (was !== null && hull < was - 4) {
        health.classList.remove("hit");
        void health.offsetWidth;
        health.classList.add("hit");
      }
      was = hull;
    },
  };
}
